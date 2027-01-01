import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { roleNames, type UUID } from '../../../packages/domain'
import { uuidSchema } from '../../../packages/validation'
import { deriveCredential } from '../auth/credential'
import { inspectRegistration, registerInstallation } from './registration'
import { authenticate, recordLogout } from './authentication'
import { databaseName, IncompatibleDatabase, withInstallation } from './schema'

const account = { username: 'Amíl01', password: ' Aa12#! ' }
const form = {
  ...account,
  confirmation: account.password,
  fullName: 'Nama Uji',
  organizationName: 'Masjid Contoh',
  address: 'Jalan Uji',
}
let installationId: UUID

beforeEach(async () => {
  installationId = (await inspectRegistration()).installationId
  await registerInstallation(installationId, form)
})

afterEach(async () => {
  vi.restoreAllMocks()
  await Dexie.delete(databaseName)
})

async function audits() {
  return withInstallation('r', async (db) => db.table('audit_logs').toArray())
}

it('menerima akun 3.4, merapikan username tanpa mengubah kata sandi dan membatasi isi sesi', async () => {
  const result = await authenticate(installationId, { ...account, username: ' AMI\u0301L01 ' })
  if (result.status !== 'authenticated') throw new Error(result.status)
  const { session } = result
  expect(session).toEqual({
    installationId,
    organizationId: expect.any(String),
    organizationName: form.organizationName,
    userId: expect.any(String),
    fullName: form.fullName,
    role: 'Superadmin',
  })
  await recordLogout(session)
  const entries = await audits()
  expect(entries).toHaveLength(3)
  for (const action of ['session.login', 'session.logout']) {
    expect(entries.find((row) => row.action === action)).toEqual({
      id: expect.any(String),
      action,
      actor_id: session.userId,
      organization_id: session.organizationId,
      created_at: expect.any(String),
    })
  }
  expect(JSON.stringify(entries)).not.toMatch(/password|salt|verifier|username|Aa12|Amíl/i)
})

it.each(roleNames)(
  'menerima pengguna aktif lain dengan peran %s pada instalasi yang sama',
  async (role) => {
    const id = crypto.randomUUID()
    const secret = await deriveCredential('Uji#02')
    await withInstallation('rw', async (db) => {
      const users = db.table('users')
      const creator = await users.toCollection().first()
      await users.update(creator.id, { is_active: false })
      await users.add({
        ...creator,
        id,
        role,
        username: 'Kedua',
        username_key: 'kedua',
        full_name: 'Petugas',
      })
      await db.table('local_credentials').add({ user_id: id, ...secret })
    })
    expect(
      await authenticate(installationId, { username: 'kedua', password: 'Uji#02' }),
    ).toMatchObject({ status: 'authenticated', session: { userId: id, fullName: 'Petugas', role } })
  },
)

it('menolak isian kosong, spasi di tengah username dan suntikan peran sebelum derivasi', async () => {
  const derive = vi.spyOn(crypto.subtle, 'deriveBits')
  for (const patch of [
    { username: ' ' },
    { username: 'dua nama' },
    { password: '' },
    { role: 'Superadmin' },
  ]) {
    expect((await authenticate(installationId, { ...account, ...patch })).status).toBe('invalid')
  }
  expect(derive).not.toHaveBeenCalled()
  expect(await audits()).toHaveLength(1)
})

it('menyamakan hasil penolakan dan biaya derivasi untuk akun salah, nonaktif atau tidak dikenal', async () => {
  const derive = vi.spyOn(crypto.subtle, 'deriveBits')
  const inputs = [
    { ...account, password: account.password.trim() },
    { ...account, username: 'asing' },
  ]
  for (const input of inputs)
    expect(await authenticate(installationId, input)).toEqual({ status: 'denied' })
  await withInstallation('rw', async (db) => {
    await db.table('users').toCollection().modify({ is_active: false })
  })
  expect(await authenticate(installationId, account)).toEqual({ status: 'denied' })
  expect(derive).toHaveBeenCalledTimes(3)
  const failed = (await audits()).filter((row) => row.action === 'session.login_failed')
  expect(failed).toHaveLength(3)
  for (const entry of failed) {
    expect(entry).toEqual({
      id: expect.any(String),
      action: 'session.login_failed',
      actor_id: null,
      organization_id: expect.any(String),
      created_at: expect.any(String),
    })
  }
})

it('tidak mempercayai parameter atau ukuran kredensial yang tidak sesuai format 3.4', async () => {
  const original = await withInstallation('r', async (db) =>
    db.table('local_credentials').toCollection().first(),
  )
  const derive = vi.spyOn(crypto.subtle, 'deriveBits')
  for (const patch of [
    { iterations: 1 },
    { algorithm: 'lain' },
    { hash: 'lain' },
    { salt: new Uint8Array(4) },
    { verifier: new Uint8Array(1) },
  ]) {
    await withInstallation('rw', async (db) =>
      db.table('local_credentials').put({ ...original, ...patch }),
    )
    expect(await authenticate(installationId, account)).toEqual({ status: 'denied' })
  }
  for (const [params] of derive.mock.calls)
    expect(params).toMatchObject({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000 })
})

it.each(['nonaktif', 'ganti kata sandi'])(
  'memeriksa ulang bila tab lain mengubah akun saat derivasi (%s)',
  async (change) => {
    const original = crypto.subtle.deriveBits.bind(crypto.subtle)
    vi.spyOn(crypto.subtle, 'deriveBits').mockImplementationOnce(async (...args) => {
      await withInstallation('rw', async (db) => {
        if (change === 'nonaktif')
          await db.table('users').toCollection().modify({ is_active: false })
        else
          await db
            .table('local_credentials')
            .toCollection()
            .modify({ verifier: new Uint8Array(32) })
      })
      return original(...args)
    })
    expect(await authenticate(installationId, account)).toEqual({ status: 'denied' })
    expect((await audits()).some((row) => row.action === 'session.login')).toBe(false)
  },
)

it('menolak instalasi lain, pendaftaran rusak dan percobaan yang sudah dibatalkan', async () => {
  await expect(authenticate(uuidSchema.parse(crypto.randomUUID()), account)).rejects.toBeInstanceOf(
    IncompatibleDatabase,
  )
  await expect(authenticate(installationId, account, AbortSignal.abort())).rejects.toMatchObject({
    name: 'AbortError',
  })
  expect(await audits()).toHaveLength(1)
  await withInstallation('rw', async (db) => db.table('local_credentials').clear())
  await expect(authenticate(installationId, account)).rejects.toBeInstanceOf(IncompatibleDatabase)
  expect((await inspectRegistration()).state).toBe('incomplete')
})

it('tidak membuat ulang instalasi yang hilang saat mencoba masuk atau mencatat keluar', async () => {
  const result = await authenticate(installationId, account)
  if (result.status !== 'authenticated') throw new Error(result.status)
  await Dexie.delete(databaseName)
  await expect(authenticate(installationId, account)).rejects.toThrow()
  await expect(recordLogout(result.session)).rejects.toThrow()
  expect(await Dexie.exists(databaseName)).toBe(false)
})
