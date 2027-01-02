import type { RoleName } from './index'

export const editableRoles = ['Admin', 'Staf/Panitia Amil'] as const satisfies readonly RoleName[]
export const operationalPermissions = [
  'receipt.create',
  'distribution.create',
  'transaction.void',
  'report.view',
  'backup.export',
] as const
const reservedPermissions = [
  'users.manage',
  'organization.manage',
  'categories.manage',
  'permissions.manage',
  'backup.restore',
  'backup.merge',
] as const

export type OperationalPermission = (typeof operationalPermissions)[number]
export type OfflinePermission = OperationalPermission | (typeof reservedPermissions)[number]
export type RolePermissions = Record<
  (typeof editableRoles)[number],
  Record<OperationalPermission, boolean>
>

export function defaultPermissions(): RolePermissions {
  const recording = { 'receipt.create': true, 'distribution.create': true }
  return {
    Admin: { ...recording, 'transaction.void': true, 'report.view': true, 'backup.export': true },
    'Staf/Panitia Amil': {
      ...recording,
      'transaction.void': false,
      'report.view': false,
      'backup.export': false,
    },
  }
}

// Hanya lima izin ini boleh dibaca dari pengaturan. Tindakan baru harus didaftarkan dulu.
export function canOffline(role: RoleName, permission: OfflinePermission, matrix: RolePermissions) {
  if (role === 'Superadmin')
    return [...reservedPermissions, ...operationalPermissions].some((key) => key === permission)
  return operationalPermissions.some((key) => key === permission && matrix[role]?.[key] === true)
}
