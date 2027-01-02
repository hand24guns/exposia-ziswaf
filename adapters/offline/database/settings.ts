import type { Dexie } from 'dexie'
import type { OfflineSession } from '../../../packages/application/loginOffline'
import {
  AccessDenied,
  UsernameTaken,
  StaleSettings,
  allowedOperations,
  checkRevision,
  requiredPermission,
  userChanges,
} from '../../../packages/application/offlineSettings'
import type { UUID } from '../../../packages/domain'
import { categories } from '../../../packages/domain/categories'
import {
  canOffline,
  defaultPermissions,
  type OfflinePermission,
} from '../../../packages/domain/offlinePermissions'
import { uuidSchema } from '../../../packages/validation'
import { categorySnapshot } from '../../../packages/validation/categories'
import {
  localUserSchema,
  organizationRecord,
  permissionRecord,
  settingsChangeSchema,
  type SettingsChange,
} from '../../../packages/validation/offlineSettings'
import { deriveCredential, type Credential } from '../auth/credential'
import { requireActor } from './authentication'
import { IncompatibleDatabase, withInstallation } from './schema'

const newId = () => uuidSchema.parse(crypto.randomUUID())

async function readCategories(db: Dexie) {
  const rows = await db
    .table('categories')
    .limit(categories.length + 1)
    .toArray()
  return categorySnapshot(rows)
}

async function updateCategories(
  db: Dexie,
  change: Extract<SettingsChange, { kind: 'categories' }>,
  revision: UUID,
  now: string,
) {
  const current = await readCategories(db)
  if (!current) throw new IncompatibleDatabase()
  if (current.revision !== change.revision) throw new StaleSettings()
  const changes = categories
    .filter(({ id }) => current.active[id] !== change.active[id])
    .map(({ id }) => ({
      target_id: id,
      before: { is_active: current.active[id] },
      after: { is_active: change.active[id] },
    }))
  if (!changes.length) return null
  await db.table('categories').bulkPut(
    categories.map(({ id }) => ({
      id,
      is_active: change.active[id],
      revision,
      updated_at: now,
    })),
  )
  return { action: 'categories.updated', changes }
}

async function readPermissions(db: Dexie) {
  const row = await db.table('settings').where('key').equals('role_permissions').first()
  // Instalasi 3.4 dan 3.5 belum punya matriks. Tolak baris rusak tanpa memberi izin bawaan.
  if (row === undefined) return { id: null, revision: null, matrix: defaultPermissions() }
  return permissionRecord.parse(row)
}

// Panggil di dalam transaksi operasi, termasuk untuk tindakan yang akan dibuat pada tahap berikutnya.
export async function requirePermission(
  db: Dexie,
  installationId: UUID,
  session: OfflineSession,
  permission: OfflinePermission,
) {
  const context = await requireActor(db, installationId, session)
  const permissions = await readPermissions(db)
  if (!canOffline(context.actor.role, permission, permissions.matrix)) throw new AccessDenied()
  return { ...context, permissions }
}

// Ringkasan untuk pemilik sesi saja. Daftar akun dan izin peran lain tidak ikut dikirim ke UI.
export function readProfile(session: OfflineSession) {
  return withInstallation('r', async (db, meta) => {
    const { actor, organization } = await requireActor(db, meta.installation_id, session)
    const { matrix } = await readPermissions(db)
    const operations = allowedOperations(actor, matrix)
    const canRecord =
      operations.includes('receipt.create') || operations.includes('distribution.create')
    const catalog = canRecord ? await readCategories(db) : null
    return {
      fullName: actor.full_name,
      organizationName: organization.name,
      operations,
      activeCategories: catalog
        ? categories.filter(({ id }) => catalog.active[id]).map(({ name }) => name)
        : null,
      canManage: canOffline(actor.role, 'permissions.manage', matrix),
    }
  })
}

export function readSettings(session: OfflineSession) {
  return withInstallation('r', async (db, meta) => {
    const { actor, organization, permissions } = await requirePermission(
      db,
      meta.installation_id,
      session,
      'permissions.manage',
    )
    for (const permission of [
      'users.manage',
      'organization.manage',
      'categories.manage',
    ] as const) {
      if (!canOffline(actor.role, permission, permissions.matrix)) throw new AccessDenied()
    }
    const users = localUserSchema.array().parse(await db.table('users').toArray())
    users.sort((a, b) => a.full_name.localeCompare(b.full_name, 'id'))
    return {
      users,
      organization: organizationRecord.parse(organization),
      permissions,
      categories: await readCategories(db),
    }
  })
}
export type SettingsSnapshot = Awaited<ReturnType<typeof readSettings>>

async function addUser(
  db: Dexie,
  input: Extract<SettingsChange, { kind: 'create' }>,
  credential: Credential,
  now: string,
) {
  const key = input.username.toLowerCase()
  if (await db.table('users').where('username_key').equals(key).count()) throw new UsernameTaken()
  const id = newId()
  await db.table('users').add({
    id,
    full_name: input.fullName,
    username: input.username,
    username_key: key,
    is_active: true,
    role: input.role,
    created_at: now,
  })
  await db.table('local_credentials').add({ user_id: id, ...credential })
  return { action: 'user.created', target_id: id, role: input.role }
}

async function persist(
  db: Dexie,
  context: Awaited<ReturnType<typeof requirePermission>>,
  change: SettingsChange,
  credential: Credential | undefined,
  revision: UUID,
  now: string,
) {
  const { actor, permissions } = context
  switch (change.kind) {
    case 'create':
      if (!credential) throw new Error()
      return addUser(db, change, credential, now)
    case 'user': {
      const user = localUserSchema.parse(await db.table('users').get(change.id))
      const patch = userChanges(actor, user, change, revision)
      await db.table('users').update(user.id, { ...patch, updated_at: now })
      return {
        action: 'user.updated',
        target_id: user.id,
        name_changed: user.full_name !== patch.full_name,
        before: { role: user.role, is_active: user.is_active },
        after: { role: patch.role, is_active: patch.is_active },
      }
    }
    case 'organization': {
      const org = organizationRecord.parse(context.organization)
      checkRevision(org.revision, change.revision)
      const values = {
        name: change.organizationName,
        address: change.address,
        phone: change.phone || null,
      }
      await db.table('settings').update(org.id, { ...values, revision, updated_at: now })
      return {
        action: 'organization.updated',
        target_id: org.id,
        fields: (['name', 'address', 'phone'] as const).filter((key) => values[key] !== org[key]),
      }
    }
    case 'categories':
      return updateCategories(db, change, revision, now)
    case 'permissions': {
      if (permissions.revision !== change.revision) throw new StaleSettings()
      const id = permissions.id ?? newId()
      const row = { id, key: 'role_permissions', matrix: change.matrix, revision, updated_at: now }
      if (permissions.id) await db.table('settings').update(id, row)
      else await db.table('settings').add(row)
      return {
        action: 'permissions.updated',
        target_id: id,
        before: permissions.matrix,
        after: change.matrix,
      }
    }
  }
}

export async function saveSettings(session: OfflineSession, input: unknown, signal?: AbortSignal) {
  const change = settingsChangeSchema.parse(input)
  signal?.throwIfAborted()
  // Web Crypto berjalan di luar transaksi. Periksa kembali hak pelaku sesudahnya.
  let credential: Credential | undefined
  if (change.kind === 'create') {
    await withInstallation('r', (db, meta) =>
      requirePermission(db, meta.installation_id, session, 'users.manage'),
    )
    credential = await deriveCredential(change.password)
  }
  await withInstallation('rw', async (db, meta) => {
    const context = await requirePermission(
      db,
      meta.installation_id,
      session,
      requiredPermission[change.kind],
    )
    signal?.throwIfAborted()
    const id = newId()
    const now = new Date().toISOString()
    const event = await persist(db, context, change, credential, id, now)
    if (event === null) return
    await db.table('audit_logs').add({
      id,
      ...event,
      actor_id: context.actor.id,
      organization_id: context.organization.id,
      created_at: now,
    })
    signal?.throwIfAborted()
  })
}
