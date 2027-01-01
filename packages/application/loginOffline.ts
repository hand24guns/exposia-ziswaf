import { z } from 'zod'
import type { RoleName, UUID } from '../domain'
import { localUserSchema } from '../validation/offlineSettings'
import { registrationSchema } from '../validation/registration'

const loginSchema = z.strictObject({
  username: registrationSchema.shape.username,
  password: z.string().min(1, 'Isi kata sandi.'),
})

// Masuk tetap tersedia untuk setiap akun aktif, terlepas dari izin operasionalnya.
export const activeUserSchema = localUserSchema.refine((user) => user.is_active)

export interface OfflineSession {
  installationId: UUID
  organizationId: UUID
  organizationName: string
  userId: UUID
  fullName: string
  role: RoleName
  accessRevision?: UUID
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
