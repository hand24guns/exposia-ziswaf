import { z } from 'zod'
import type { RoleName, UUID } from '../domain'
import { roleNameSchema, uuidSchema } from '../validation'
import { registrationSchema } from '../validation/registration'

const loginSchema = z.strictObject({
  username: registrationSchema.shape.username,
  password: z.string().min(1, 'Isi kata sandi.'),
})

// Semua peran aktif boleh masuk. Izin operasional akan diatur tersendiri.
export const activeUserSchema = z
  .object({
    id: uuidSchema,
    username: registrationSchema.shape.username,
    username_key: z.string(),
    full_name: z.string().trim().min(1),
    role: roleNameSchema,
    is_active: z.literal(true),
  })
  .refine((user) => user.username.toLowerCase() === user.username_key)

export interface OfflineSession {
  installationId: UUID
  organizationId: UUID
  organizationName: string
  userId: UUID
  fullName: string
  role: RoleName
}

export type LoginForm = z.input<typeof loginSchema>

interface LoginServices<Credential> {
  read: (usernameKey: string) => Promise<Credential | undefined>
  verify: (password: string, credential: Credential | undefined) => Promise<boolean>
  confirm: (usernameKey: string, verified: Credential | undefined) => Promise<OfflineSession | null>
}

export async function loginOffline<Credential>(
  input: unknown,
  services: LoginServices<Credential>,
) {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) {
    return { status: 'invalid', errors: z.flattenError(parsed.error).fieldErrors } as const
  }
  const key = parsed.data.username.toLowerCase()
  const candidate = await services.read(key)
  // Web Crypto harus selesai di luar transaksi database.
  const valid = await services.verify(parsed.data.password, candidate)
  const session = await services.confirm(key, valid ? candidate : undefined)
  return session ? ({ status: 'authenticated', session } as const) : ({ status: 'denied' } as const)
}
