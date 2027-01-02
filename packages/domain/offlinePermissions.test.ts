import { expect, it } from 'vitest'
import { roleNames } from './index'
import {
  canOffline,
  defaultPermissions,
  editableRoles,
  operationalPermissions,
  type OfflinePermission,
} from './offlinePermissions'

it('memberi dua izin pencatatan kepada Staf dan kelima izin kepada Admin serta Superadmin', () => {
  const matrix = defaultPermissions()
  for (const role of roleNames) {
    const allowed = operationalPermissions.filter((permission) =>
      canOffline(role, permission, matrix),
    )
    expect(allowed).toEqual(
      role === 'Staf/Panitia Amil'
        ? ['receipt.create', 'distribution.create']
        : operationalPermissions,
    )
  }
})

it.each([
  'users.manage',
  'organization.manage',
  'categories.manage',
  'permissions.manage',
  'backup.restore',
  'backup.merge',
] as const)('membatasi %s pada Superadmin sekalipun ada kunci tambahan', (key) => {
  const matrix = defaultPermissions()
  for (const role of editableRoles) {
    Object.assign(matrix[role], { [key]: true })
    expect(canOffline(role, key, matrix)).toBe(false)
  }
  expect(canOffline('Superadmin', key, matrix)).toBe(true)
})

it('izin dapat dicabut dan diberikan per peran tanpa mengubah akses Superadmin atau nilai awal', () => {
  const matrix = defaultPermissions()
  for (const key of operationalPermissions) {
    matrix.Admin[key] = false
    matrix['Staf/Panitia Amil'][key] = true
    expect(canOffline('Admin', key, matrix)).toBe(false)
    expect(canOffline('Staf/Panitia Amil', key, matrix)).toBe(true)
    expect(canOffline('Superadmin', key, matrix)).toBe(true)
    expect(canOffline('Admin', key, defaultPermissions())).toBe(true)
  }
  for (const role of roleNames)
    expect(canOffline(role, 'reset' as OfflinePermission, matrix)).toBe(false)
})
