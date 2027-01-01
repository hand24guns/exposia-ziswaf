import { z } from 'zod'
import type { UUID } from '../domain'
import { uuidSchema } from '../validation'
import { registrationSchema } from '../validation/registration'

export interface InitialRegistration<Credential> {
  organization: {
    id: UUID
    key: 'organization'
    name: string
    address: string
    phone: string | null
    created_by: UUID
    created_at: string
  }
  user: {
    id: UUID
    full_name: string
    username: string
    username_key: string
    role: 'Superadmin'
    is_active: true
    created_at: string
  }
  credential: Credential
  audit: {
    id: UUID
    action: 'installation.registered'
    actor_id: UUID
    organization_id: UUID
    created_at: string
  }
}

interface RegistrationServices<Credential> {
  deriveCredential: (password: string) => Promise<Credential>
  save: (records: InitialRegistration<Credential>) => Promise<'created' | 'already-registered'>
}

const newId = () => uuidSchema.parse(crypto.randomUUID())

export async function registerOffline<Credential>(
  input: unknown,
  services: RegistrationServices<Credential>,
) {
  const parsed = registrationSchema.safeParse(input)
  if (!parsed.success) {
    return { status: 'invalid', errors: z.flattenError(parsed.error).fieldErrors } as const
  }

  const { organizationName, address, phone, fullName, username, password } = parsed.data
  // Derivasi berlangsung sebelum transaksi IndexedDB. Hanya hasilnya diteruskan ke penyimpanan.
  const credential = await services.deriveCredential(password)
  const userId = newId()
  const organizationId = newId()
  const now = new Date().toISOString()
  const status = await services.save({
    organization: {
      id: organizationId,
      key: 'organization',
      name: organizationName,
      address,
      phone: phone || null,
      created_by: userId,
      created_at: now,
    },
    user: {
      id: userId,
      full_name: fullName,
      username,
      username_key: username.toLowerCase(),
      role: 'Superadmin',
      is_active: true,
      created_at: now,
    },
    credential,
    audit: {
      id: newId(),
      action: 'installation.registered',
      actor_id: userId,
      organization_id: organizationId,
      created_at: now,
    },
  })
  return { status } as const
}
