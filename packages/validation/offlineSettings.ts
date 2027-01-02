import { z } from 'zod'
import { editableRoles, operationalPermissions } from '../domain/offlinePermissions'
import { categoryStatesSchema } from './categories'
import { roleNameSchema, uuidSchema } from './index'
import { registrationSchema } from './registration'

// z.record dengan enum memeriksa kelengkapan dan menolak kunci di luar daftar.
export const permissionsSchema = z.record(
  z.enum(editableRoles),
  z.record(z.enum(operationalPermissions), z.boolean()),
)

const { username, password, confirmation, organizationName, address, phone } =
  registrationSchema.shape
const fullName = z.string().trim().min(1, 'Isi nama lengkap pengguna.')
const revision = uuidSchema.nullable()

export const localUserSchema = z
  .object({
    id: uuidSchema,
    username,
    username_key: z.string(),
    full_name: fullName,
    role: roleNameSchema,
    is_active: z.boolean(),
    revision: uuidSchema.optional(),
    access_revision: uuidSchema.optional(),
  })
  .refine((user) => user.username.toLowerCase() === user.username_key)

export const organizationRecord = z.object({
  id: uuidSchema,
  key: z.literal('organization'),
  name: organizationName,
  address,
  phone: phone.nullable(),
  revision: uuidSchema.optional(),
})
export const permissionRecord = z.object({
  id: uuidSchema,
  key: z.literal('role_permissions'),
  matrix: permissionsSchema,
  revision: uuidSchema,
})

export const settingsChangeSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('create'),
      fullName,
      username,
      role: roleNameSchema,
      password,
      confirmation,
    })
    .refine((form) => form.password === form.confirmation, {
      path: ['confirmation'],
      message: 'Konfirmasi kata sandi belum cocok.',
    }),
  z.strictObject({
    kind: z.literal('user'),
    id: uuidSchema,
    revision,
    fullName,
    role: roleNameSchema,
    isActive: z.boolean(),
  }),
  z.strictObject({ kind: z.literal('organization'), revision, organizationName, address, phone }),
  z.strictObject({ kind: z.literal('categories'), revision, active: categoryStatesSchema }),
  z.strictObject({ kind: z.literal('permissions'), revision, matrix: permissionsSchema }),
])

export type SettingsChange = z.infer<typeof settingsChangeSchema>
export type LocalUser = z.infer<typeof localUserSchema>
export type Organization = z.infer<typeof organizationRecord>
