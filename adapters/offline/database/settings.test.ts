import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ZodError } from 'zod'
import {
  AccessDenied,
  OwnAccessChange,
  StaleSettings,
  UsernameTaken,
} from '../../../packages/application/offlineSettings'
import type { OfflineSession } from '../../../packages/application/loginOffline'
import {
  defaultPermissions,
  editableRoles,
  type OfflinePermission,
} from '../../../packages/domain/offlinePermissions'
import { categories } from '../../../packages/domain/categories'
import { categorySnapshot } from '../../../packages/validation/categories'
import type { LocalUser } from '../../../packages/validation/offlineSettings'
import { inspectRegistration, registerInstallation } from './registration'
import { authenticate, forgetSession, recordLogout } from './authentication'
import { databaseName, withInstallation } from './schema'
import { readProfile, readSettings, requirePermission, saveSettings } from './settings'

const initial = {
  username: 'Pertama',
  password: 'Awal#123',
  confirmation: 'Awal#123',
  fullName: 'Nama Awal',
  organizationName: 'Masjid Uji',
  address: 'Jalan Contoh',
}
const create = {
  kind: 'create',
  username: 'Kedua',
  password: ' Baru123 ',
  confirmation: ' Baru123 ',
  fullName: 'Nama Kedua',
  role: 'Staf/Panitia Amil',
}
const org = {
  kind: 'organization',
  revision: null,
  organizationName: ' Masjid Baru ',
  address: ' Jl. Pagi ',
  phone: ' 0812 34 ',
}
const permissions = () => ({ kind: 'permissions', revision: null, matrix: defaultPermissions() })
const edit = (user: LocalUser) => ({
  kind: 'user',
  id: user.id,
  revision: user.revision ?? null,
  role: user.role,
  fullName: user.full_name,
  isActive: user.is_active,
})
const [fitrah, mal] = categories
const initialCategories = categorySnapshot([])!
const disableFitrah = {
  kind: 'categories',
  revision: null,
  active: { ...initialCategories.active, [fitrah.id]: false },
}
let session: OfflineSession

async function login({ username, password }: { username: string; password: string }) {
  const result = await authenticate((await inspectRegistration()).installationId, {
    username,
    password,
  })
  if (result.status !== 'authenticated') throw new Error(result.status)
  return result.session
}
const audits = () => withInstallation('r', (db) => db.table('audit_logs').toArray())
const credentials = () => withInstallation('r', (db) => db.table('local_credentials').toArray())
const other = async () =>
  (await readSettings(session)).users.find((user) => user.id !== session.userId)!
const allowed = (user: OfflineSession, key: OfflinePermission) =>
  withInstallation('r', (db, meta) => requirePermission(db, meta.installation_id, user, key))

beforeEach(async () => {
  await registerInstallation((await inspectRegistration()).installationId, initial)
  session = await login(initial)
})
afterEach(async () => {
  vi.restoreAllMocks()
  await Dexie.delete(databaseName)
})

it('membaca versi 3.5 tanpa menulis data bawaan dan mengubah identitas tanpa mengganti UUID', async () => {
  const old = await readSettings(session)
  expect(old.permissions).toEqual({ id: null, revision: null, matrix: defaultPermissions() })
  expect(await withInstallation('r', (db) => db.table('settings').count())).toBe(1)
  await saveSettings(session, org)
  const data = await readSettings(session)
  expect(data.organization).toMatchObject({
    id: old.organization.id,
    name: 'Masjid Baru',
    address: 'Jl. Pagi',
    phone: '0812 34',
  })
  expect((await login(initial)).organizationName).toBe('Masjid Baru')
  expect((await inspectRegistration()).state).toBe('registered')
  await expect(saveSettings(session, org)).rejects.toThrow(StaleSettings)
  await saveSettings(session, { ...org, revision: data.organization.revision, phone: '' })
  expect((await readSettings(session)).organization.phone).toBeNull()
  expect((await audits()).filter((row) => row.action === 'organization.updated')).toHaveLength(2)
  expect(JSON.stringify(await audits())).not.toMatch(/0812|Jl. Pagi|Masjid Baru/)
})

it('menyimpan pengguna, kredensial unik dan audit tanpa isi rahasia, serta mempertahankan akun nonaktif', async () => {
  await saveSettings(session, { ...create, username: ' Kedua ', fullName: ' Nama Kedua ' })
  const user = await other()
  expect(user).toMatchObject({
    username: 'Kedua',
    username_key: 'kedua',
    is_active: true,
    full_name: 'Nama Kedua',
  })
  const secrets = await credentials()
  expect(secrets).toHaveLength(2)
  expect(secrets[0].salt).not.toEqual(secrets[1].salt)
  expect((await login({ ...create, username: ' kEDUA ' })).role).toBe('Staf/Panitia Amil')
  await saveSettings(session, {
    ...edit(user),
    fullName: 'Nama Baru',
    role: 'Admin',
    isActive: false,
  })
  const changed = await other()
  expect(changed).toMatchObject({
    id: user.id,
    role: 'Admin',
    is_active: false,
    full_name: 'Nama Baru',
  })
  await expect(login(create)).rejects.toThrow('denied')
  await expect(saveSettings(session, { ...create, username: 'kEdua' })).rejects.toThrow(
    UsernameTaken,
  )
  await expect(saveSettings(session, edit(user))).rejects.toThrow(StaleSettings)
  await saveSettings(session, { ...edit(changed), isActive: true })
  expect((await login(create)).role).toBe('Admin')
  expect(await credentials()).toEqual(secrets)
  const log = await audits()
  expect(log).toContainEqual(
    expect.objectContaining({
      action: 'user.created',
      target_id: user.id,
      actor_id: session.userId,
      organization_id: session.organizationId,
    }),
  )
  expect(log).toContainEqual(
    expect.objectContaining({
      action: 'user.updated',
      before: { role: create.role, is_active: true },
      after: { role: 'Admin', is_active: false },
    }),
  )
  expect(JSON.stringify([log, await readSettings(session)])).not.toMatch(
    /salt|verifier|password|confirmation|Baru123|Awal#123/i,
  )
})

it.each(editableRoles)(
  'melarang %s membaca atau menulis pengaturan meski diberi semua izin operasional',
  async (role) => {
    await saveSettings(session, { ...create, role })
    const unprivileged = await login(create)
    const settings = permissions()
    settings.matrix[role] = { ...settings.matrix.Admin }
    await saveSettings(session, settings)
    expect((await readProfile(unprivileged)).operations).toHaveLength(5)
    await expect(readSettings(unprivileged)).rejects.toThrow(AccessDenied)
    await expect(
      readSettings({ ...unprivileged, role: 'Superadmin', userId: session.userId }),
    ).rejects.toThrow(AccessDenied)
    for (const input of [org, permissions(), edit(await other()), create, disableFitrah])
      await expect(saveSettings(unprivileged, input)).rejects.toThrow(AccessDenied)
    for (const permission of ['backup.restore', 'backup.merge'] as const)
      await expect(allowed(unprivileged, permission)).rejects.toThrow(AccessDenied)
  },
)

it('menerapkan izin terbaru per peran, menolak penyimpanan versi lama dan tetap mengizinkan login', async () => {
  await saveSettings(session, create)
  const staff = await login(create)
  await expect(allowed(staff, 'report.view')).rejects.toThrow(AccessDenied)
  const settings = permissions()
  settings.matrix['Staf/Panitia Amil']['report.view'] = true
  await saveSettings(session, settings)
  await allowed(staff, 'report.view')
  await expect(saveSettings(session, permissions())).rejects.toThrow(StaleSettings)
  const { matrix, revision } = (await readSettings(session)).permissions
  const role = matrix['Staf/Panitia Amil']
  role['report.view'] = role['receipt.create'] = role['distribution.create'] = false
  await saveSettings(session, { kind: 'permissions', matrix, revision })
  await expect(allowed(staff, 'report.view')).rejects.toThrow(AccessDenied)
  expect((await readProfile(await login(create))).operations).toEqual([])
  expect((await readProfile(session)).operations).toHaveLength(5)
  const changes = (await audits()).filter((row) => row.action === 'permissions.updated')
  expect(changes).toHaveLength(2)
  expect(changes).toContainEqual(
    expect.objectContaining({ before: defaultPermissions(), after: settings.matrix }),
  )
})

it('menolak matriks tidak lengkap, peran atau izin tambahan, isian tidak valid dan kata sandi salah sebelum penulisan', async () => {
  const { matrix } = permissions()
  const derive = vi.spyOn(crypto.subtle, 'deriveBits')
  const before = await readSettings(session)
  for (const patch of [
    { Superadmin: matrix.Admin },
    { Admin: {} },
    { Admin: { ...matrix.Admin, 'backup.merge': true } },
    { Admin: { ...matrix.Admin, 'categories.manage': true } },
    { Admin: { ...matrix.Admin, 'receipt.create': 'true' } },
    { Admin: { ...matrix.Admin, reset: true } },
  ]) {
    await expect(
      saveSettings(session, { ...permissions(), matrix: { ...matrix, ...patch } }),
    ).rejects.toThrow(ZodError)
  }
  for (const input of [
    { ...org, phone: 'xx' },
    { ...org, address: ' ' },
    { ...create, role: 'Owner' },
    { ...create, confirmation: 'salah' },
    { ...create, username: 'dua kata' },
    { ...create, password: '123456', confirmation: '123456' },
    { ...create, is_active: true },
    { ...create, fullName: ' ' },
  ]) {
    await expect(saveSettings(session, input)).rejects.toThrow(ZodError)
  }
  expect(derive).not.toHaveBeenCalled()
  expect(await readSettings(session)).toEqual(before)
  expect(await audits()).toHaveLength(2)
})

it('tidak memakai izin bawaan jika matriks yang tersimpan rusak', async () => {
  await saveSettings(session, permissions())
  await withInstallation('rw', (db) =>
    db.table('settings').where('key').equals('role_permissions').modify({ matrix: {} }),
  )
  await expect(readProfile(session)).rejects.toThrow(ZodError)
  await expect(saveSettings(session, org)).rejects.toThrow(ZodError)
})

it('mengunci peran dan status diri tetapi dapat mengganti nama', async () => {
  const own = edit((await readSettings(session)).users[0]!)
  for (const patch of [{ role: 'Admin' }, { isActive: false }])
    await expect(saveSettings(session, { ...own, ...patch })).rejects.toThrow(OwnAccessChange)
  await saveSettings(session, { ...own, fullName: 'Nama Diperbarui' })
  expect((await readProfile(session)).fullName).toBe('Nama Diperbarui')
})

it('dua Superadmin yang saling menonaktifkan tidak dapat mengunci instalasi', async () => {
  await saveSettings(session, { ...create, role: 'Superadmin' })
  const second = await login(create)
  const users = (await readSettings(session)).users
  const results = await Promise.allSettled(
    [session, second].map((s) =>
      saveSettings(s, { ...edit(users.find((u) => u.id !== s.userId)!), isActive: false }),
    ),
  )
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
  expect(
    await withInstallation('r', (db) =>
      db
        .table('users')
        .filter((row) => row.is_active === true && row.role === 'Superadmin')
        .count(),
    ),
  ).toBe(1)
})

it('mengakhiri sesi lama setelah perubahan akses walaupun peran dikembalikan', async () => {
  await saveSettings(session, { ...create, role: 'Superadmin' })
  const second = await login(create)
  await saveSettings(session, { ...edit(await other()), role: 'Admin' })
  await expect(saveSettings(second, org)).rejects.toThrow(AccessDenied)
  await expect(saveSettings(second, disableFitrah)).rejects.toThrow(AccessDenied)
  await saveSettings(session, { ...edit(await other()), role: 'Superadmin' })
  await expect(readSettings(second)).rejects.toThrow(AccessDenied)
  await saveSettings(await login(create), org)
  await recordLogout(session)
  await expect(readSettings(session)).rejects.toThrow(AccessDenied)
})

it('menolak sesi yang berakhir saat derivasi dan tidak meninggalkan data pengguna', async () => {
  const original = crypto.subtle.deriveBits.bind(crypto.subtle)
  vi.spyOn(crypto.subtle, 'deriveBits').mockImplementationOnce(async (...args) => {
    forgetSession(session)
    return original(...args)
  })
  await expect(saveSettings(session, create)).rejects.toThrow(AccessDenied)
  expect(await credentials()).toHaveLength(1)
  expect(await audits()).toHaveLength(2)
})

it('menangani dua tab yang menambah username identik dalam waktu bersamaan', async () => {
  const results = await Promise.allSettled(
    [create, { ...create, username: ' KEDUA ' }].map((input) => saveSettings(session, input)),
  )
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
  expect(await credentials()).toHaveLength(2)
  expect((await readSettings(session)).users).toHaveLength(2)
  expect(await audits()).toHaveLength(3)
})

it('membatalkan setiap jenis perubahan beserta kredensial saat audit gagal', async () => {
  const before = await readSettings(session)
  const original = IDBObjectStore.prototype.add
  vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
    this: IDBObjectStore,
    value,
    key,
  ) {
    if (this.name === 'audit_logs') throw new DOMException('Simulasi', 'QuotaExceededError')
    return original.call(this, value, key)
  })
  for (const input of [
    org,
    { ...edit(before.users[0]!), fullName: 'Data Baru' },
    create,
    permissions(),
    disableFitrah,
  ]) {
    await expect(saveSettings(session, input)).rejects.toMatchObject({ name: 'QuotaExceededError' })
    expect(await readSettings(session)).toEqual(before)
    expect(await credentials()).toHaveLength(1)
    expect(await audits()).toHaveLength(2)
  }
})

it('menolak login yang tumpang tindih dengan perubahan hak akses tanpa merusak akun', async () => {
  await saveSettings(session, create)
  const user = await other()
  const original = crypto.subtle.deriveBits.bind(crypto.subtle)
  vi.spyOn(crypto.subtle, 'deriveBits').mockImplementationOnce(async (...args) => {
    await saveSettings(session, { ...edit(user), role: 'Admin' })
    return original(...args)
  })
  await expect(login(create)).rejects.toThrow('denied')
  expect((await login(create)).role).toBe('Admin')
})

it('membatasi pengaturan pada organisasi, instalasi dan kredensial yang masih utuh', async () => {
  const before = await readSettings(session)
  await withInstallation('rw', async (db) => {
    const settings = db.table('settings')
    const org = await settings.get(before.organization.id)
    await settings.delete(org.id)
    await settings.add({ ...org, id: crypto.randomUUID() })
  })
  await expect(readSettings(session)).rejects.toThrow(AccessDenied)
  await expect(saveSettings(session, org)).rejects.toThrow(AccessDenied)
  const current = await login(initial)
  await withInstallation('rw', (db) =>
    db.table('local_credentials').update(current.userId, { salt: new Uint8Array(2) }),
  )
  await expect(saveSettings(current, org)).rejects.toThrow(AccessDenied)
  await Dexie.delete(databaseName)
  await expect(readSettings(current)).rejects.toThrow()
  expect(await Dexie.exists(databaseName)).toBe(false)
})

it('mempertahankan transaksi, detail dan jejak audit saat kategori nonaktif lalu aktif kembali', async () => {
  const original = await readSettings(session)
  expect(original.categories).toEqual(initialCategories)
  const header = {
    id: crypto.randomUUID(),
    category_id: fitrah.id,
    status: 'void',
    void_reason: 'Contoh',
  }
  const item = {
    id: crypto.randomUUID(),
    transaction_id: header.id,
    asset_type: 'money',
    amount: 1000,
  }
  const previous = await audits()
  await withInstallation('rw', async (db) => {
    expect(await db.table('categories').count()).toBe(0)
    await db.table('transactions').add(header)
    await db.table('transaction_items').add(item)
  })
  await saveSettings(session, { kind: 'categories', ...initialCategories })
  expect(await audits()).toEqual(previous)
  await saveSettings(session, disableFitrah)
  const changed = (await readSettings(session)).categories!
  expect(changed.active).toEqual(disableFitrah.active)
  expect((await readProfile(session)).activeCategories).not.toContain(fitrah.name)
  expect(await withInstallation('r', (db) => db.table('categories').count())).toBe(6)
  await saveSettings(session, {
    kind: 'categories',
    revision: changed.revision,
    active: initialCategories.active,
  })
  const restored = (await readSettings(session)).categories!
  expect(restored.active).toEqual(original.categories!.active)
  expect(restored.revision).not.toBe(changed.revision)
  await withInstallation('r', async (db) => {
    expect(await db.table('transactions').toArray()).toEqual([header])
    expect(await db.table('transaction_items').toArray()).toEqual([item])
    const rows = await db.table('categories').toArray()
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set(categories.map((c) => c.id)))
  })
  const logs = await audits()
  expect(logs).toHaveLength(previous.length + 2)
  expect(logs).toEqual(expect.arrayContaining(previous))
  for (const { revision, active } of [changed, restored]) {
    const enabled = active[fitrah.id]
    expect(logs.find((row) => row.id === revision)).toMatchObject({
      action: 'categories.updated',
      actor_id: session.userId,
      organization_id: session.organizationId,
      changes: [
        { target_id: fitrah.id, before: { is_active: !enabled }, after: { is_active: enabled } },
      ],
    })
  }
})

it('hanya menerima satu revisi saat dua tab mengubah kategori bersamaan', async () => {
  const second = await login(initial)
  const otherChange = { ...disableFitrah, active: { ...initialCategories.active, [mal.id]: false } }
  const results = await Promise.allSettled([
    saveSettings(session, disableFitrah),
    saveSettings(second, otherChange),
  ])
  const failed = results.find((result) => result.status === 'rejected')
  expect(failed?.reason).toBeInstanceOf(StaleSettings)
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
  const current = (await readSettings(session)).categories!
  expect(current.active).toEqual(
    results[0].status === 'fulfilled' ? disableFitrah.active : otherChange.active,
  )
  expect((await audits()).filter((log) => log.action === 'categories.updated')).toHaveLength(1)
})

it('tidak mengaktifkan ulang atau menimpa kategori yang rusak dan tetap menyediakan pengaturan lain', async () => {
  await saveSettings(session, disableFitrah)
  const changed = (await readSettings(session)).categories!
  await withInstallation('rw', (db) => db.table('categories').update(mal.id, { is_active: 'true' }))
  expect((await readProfile(session)).activeCategories).toBeNull()
  const corrupted = await readSettings(session)
  expect(corrupted.categories).toBeNull()
  expect(corrupted.users).toHaveLength(1)
  const before = await audits()
  await expect(
    saveSettings(session, {
      ...disableFitrah,
      revision: changed.revision,
      active: initialCategories.active,
    }),
  ).rejects.toThrow()
  expect(await audits()).toEqual(before)
  expect((await readSettings(session)).categories).toBeNull()
})
