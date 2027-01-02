import type { UUID } from '../domain'
import {
  canOffline,
  operationalPermissions,
  type OfflinePermission,
  type RolePermissions,
} from '../domain/offlinePermissions'
import type { LocalUser, SettingsChange } from '../validation/offlineSettings'
import type { OfflineSession } from './loginOffline'

export class AccessDenied extends Error {}
export class StaleSettings extends Error {}
export class OwnAccessChange extends Error {}
export class UsernameTaken extends Error {}

export const requiredPermission = {
  create: 'users.manage',
  user: 'users.manage',
  organization: 'organization.manage',
  categories: 'categories.manage',
  permissions: 'permissions.manage',
} as const satisfies Record<SettingsChange['kind'], OfflinePermission>

export function checkActor(session: OfflineSession, actor: LocalUser) {
  if (
    !actor.is_active ||
    actor.id !== session.userId ||
    actor.role !== session.role ||
    actor.access_revision !== session.accessRevision
  )
    throw new AccessDenied()
}

export function allowedOperations(actor: LocalUser, matrix: RolePermissions) {
  return operationalPermissions.filter((permission) => canOffline(actor.role, permission, matrix))
}

export function checkRevision(stored: UUID | undefined, expected: UUID | null) {
  if ((stored ?? null) !== expected) throw new StaleSettings()
}

export function userChanges(
  actor: LocalUser,
  user: LocalUser,
  input: Extract<SettingsChange, { kind: 'user' }>,
  revision: UUID,
) {
  checkRevision(user.revision, input.revision)
  const accessChanged = user.role !== input.role || user.is_active !== input.isActive
  // Pelaku harus selalu tetap Superadmin aktif, termasuk bila dua tab mengedit bersamaan.
  if (actor.id === user.id && accessChanged) throw new OwnAccessChange()
  return {
    full_name: input.fullName,
    role: input.role,
    is_active: input.isActive,
    revision,
    ...(accessChanged ? { access_revision: revision } : {}),
  }
}
