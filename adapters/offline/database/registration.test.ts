import 'fake-indexeddb/auto'
import { pbkdf2Sync } from 'node:crypto'
import { Dexie } from 'dexie'
import { afterEach, expect, it, vi } from 'vitest'
import { uuidSchema } from '../../../packages/validation'
import { deriveCredential } from '../auth/credential'
import { inspectRegistration, registerInstallation } from './registration'
import { databaseName, IncompatibleDatabase, withInstallation } from './schema'

const form = {
  organizationName: ' Masjid Uji ',
  address: 'Alamat uji',
  phone: '',
  fullName: 'Nama Contoh',
  username: 'Panitia01',
  password: 'Contoh#1!',
  confirmation: 'Contoh#1!',
}

afterEach(async () => {
  vi.restoreAllMocks()
  await Dexie.delete(databaseName)
})

it('menghasilkan verifier Web Crypto yang dapat dibaca ulang dan salt baru per akun', async () => {
  const one = await deriveCredential(form.password)
  const two = await deriveCredential(form.password)
  expect(one.salt).toHaveLength(16)
  expect(two.salt).not.toEqual(one.salt)
  expect(two.verifier).not.toEqual(one.verifier)
  expect(one).toMatchObject({ algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 600000 })
  expect(one.verifier).toEqual(
    new Uint8Array(pbkdf2Sync(form.password, one.salt, 600000, 32, 'sha256')),
  )
})

it('menyimpan satu organisasi, Superadmin, kredensial terpisah dan audit tanpa kata sandi', async () => {
  const { installationId, state } = await inspectRegistration()
  expect(state).toBe('empty')
  expect(await registerInstallation(installationId, form)).toEqual({ status: 'created' })
  expect(await inspectRegistration()).toEqual({ installationId, state: 'registered' })
  await withInstallation('r', async (db) => {
    const organization = await db.table('settings').where('key').equals('organization').first()
    const user = await db.table('users').where('username_key').equals('panitia01').first()
    const audit = await db.table('audit_logs').toArray()
    const credentials = await db.table('local_credentials').toArray()
    expect(organization).toMatchObject({
      name: 'Masjid Uji',
      address: form.address,
      phone: null,
      created_by: user.id,
    })
    expect(user).toMatchObject({
      username: 'Panitia01',
      full_name: form.fullName,
      role: 'Superadmin',
      is_active: true,
    })
    expect(credentials).toHaveLength(1)
    expect(credentials[0]).toMatchObject({ user_id: user.id, verifier: expect.any(Uint8Array) })
    expect(audit).toEqual([
      {
        id: expect.any(String),
        action: 'installation.registered',
        actor_id: user.id,
        organization_id: organization.id,
        created_at: user.created_at,
      },
    ])
    const ids = [organization.id, user.id, audit[0].id, installationId].map((id) =>
      uuidSchema.parse(id),
    )
    expect(new Set(ids).size).toBe(4)
    expect(JSON.stringify([organization, user, audit])).not.toMatch(
      /password|confirmation|verifier|salt/i,
    )
    expect(JSON.stringify(await Promise.all(db.tables.map((t) => t.toArray())))).not.toContain(
      form.password,
    )
  })
})

it('menolak isian salah sebelum derivasi dan sebelum ada penulisan', async () => {
  const before = await inspectRegistration()
  const derive = vi.spyOn(crypto.subtle, 'deriveBits')
  const result = await registerInstallation(before.installationId, {
    ...form,
    confirmation: 'beda',
  })
  expect(result).toMatchObject({ status: 'invalid', errors: { confirmation: expect.any(Array) } })
  expect(derive).not.toHaveBeenCalled()
  expect(await inspectRegistration()).toEqual(before)
})

it('dua tab dengan identitas berbeda hanya dapat mendaftar sekali', async () => {
  const { installationId } = await inspectRegistration()
  const other = { ...form, username: 'Panitia02', organizationName: 'Lembaga Kedua' }
  const results = await Promise.all([
    registerInstallation(installationId, form),
    registerInstallation(installationId, other),
  ])
  expect(results.map((r) => r.status).sort()).toEqual(['already-registered', 'created'])
  await withInstallation('rw', async (db) => {
    for (const table of ['users', 'settings', 'audit_logs', 'local_credentials']) {
      expect(await db.table(table).count()).toBe(1)
    }
    const user = await db.table('users').toCollection().first()
    const org = await db.table('settings').toCollection().first()
    expect(org.name).toBe(
      user.username === form.username ? form.organizationName.trim() : other.organizationName,
    )
    await db.table('users').update(user.id, { is_active: false })
  })
  expect((await inspectRegistration()).state).toBe('registered')
  expect((await registerInstallation(installationId, form)).status).toBe('already-registered')
})

it('kegagalan menulis audit membatalkan ketiga baris sebelumnya dan memungkinkan percobaan ulang', async () => {
  const first = await inspectRegistration()
  const original = IDBObjectStore.prototype.add
  const write = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
    this: IDBObjectStore,
    value,
    key,
  ) {
    if (this.name === 'audit_logs') throw new DOMException('Simulasi', 'QuotaExceededError')
    return original.call(this, value, key)
  })
  await expect(registerInstallation(first.installationId, form)).rejects.toMatchObject({
    name: 'QuotaExceededError',
  })
  write.mockRestore()
  expect(await inspectRegistration()).toEqual(first)
  expect((await registerInstallation(first.installationId, form)).status).toBe('created')
})

it('tidak mengambil alih instalasi lain atau data lama yang tidak lengkap', async () => {
  const { installationId } = await inspectRegistration()
  await expect(
    registerInstallation(uuidSchema.parse(crypto.randomUUID()), form),
  ).rejects.toBeInstanceOf(IncompatibleDatabase)
  await withInstallation('rw', async (db) => {
    await db.table('transactions').add({ id: crypto.randomUUID() })
  })
  expect((await inspectRegistration()).state).toBe('incomplete')
  await expect(registerInstallation(installationId, form)).rejects.toBeInstanceOf(
    IncompatibleDatabase,
  )
  await withInstallation('r', async (db) => {
    expect(await db.table('users').count()).toBe(0)
    expect(await db.table('transactions').count()).toBe(1)
  })
})
