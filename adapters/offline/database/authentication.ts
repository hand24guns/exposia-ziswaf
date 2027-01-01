import type { Dexie } from 'dexie'
import {
  activeUserSchema,
  loginOffline,
  type OfflineSession,
} from '../../../packages/application/loginOffline'
import type { UUID } from '../../../packages/domain'
import { uuidSchema } from '../../../packages/validation'
import { sameCredential, validCredential, verifyPassword } from '../auth/credential'
import { readRegistration } from './registration'
import { IncompatibleDatabase, withInstallation } from './schema'

async function organizationFor(db: Dexie, currentId: UUID, expectedId: UUID) {
  if (currentId !== expectedId) throw new IncompatibleDatabase()
  const registration = await readRegistration(db)
  if (registration.state !== 'registered') throw new IncompatibleDatabase()
  return registration.organization
}

async function readCandidate(db: Dexie, key: string, organizationId: UUID) {
  const row = await db.table('users').where('username_key').equals(key).first()
  const user = activeUserSchema.safeParse(row)
  if (!user.success) return
  const credential: unknown = await db.table('local_credentials').get(user.data.id)
  if (!validCredential(credential)) return
  return { organizationId, user: user.data, credential }
}

type Candidate = NonNullable<Awaited<ReturnType<typeof readCandidate>>>

function audit(
  db: Dexie,
  organizationId: UUID,
  event:
    | { action: 'session.login' | 'session.logout'; actor_id: UUID }
    | { action: 'session.login_failed'; actor_id: null },
) {
  return db.table('audit_logs').add({
    id: uuidSchema.parse(crypto.randomUUID()),
    ...event,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  })
}

export function authenticate(installationId: UUID, input: unknown, signal?: AbortSignal) {
  return loginOffline<Candidate>(input, {
    read: (key) =>
      withInstallation('r', async (db, meta) => {
        const org = await organizationFor(db, meta.installation_id, installationId)
        return readCandidate(db, key, org.id)
      }),
    verify: (password, candidate) => verifyPassword(password, candidate?.credential),
    confirm: (key, verified) =>
      withInstallation('rw', async (db, meta) => {
        // Nama pengguna, status akun atau kata sandi bisa berubah di tab lain selama derivasi.
        const org = await organizationFor(db, meta.installation_id, installationId)
        const current = await readCandidate(db, key, org.id)
        signal?.throwIfAborted()
        if (
          !verified ||
          !current ||
          verified.organizationId !== org.id ||
          current.user.id !== verified.user.id ||
          !sameCredential(verified.credential, current.credential)
        ) {
          await audit(db, org.id, { action: 'session.login_failed', actor_id: null })
          return null
        }
        const { id, full_name, role } = current.user
        await audit(db, org.id, { action: 'session.login', actor_id: id })
        return {
          installationId,
          organizationId: org.id,
          organizationName: org.name,
          userId: id,
          fullName: full_name,
          role,
        }
      }),
  })
}

export function recordLogout(session: OfflineSession) {
  return withInstallation('rw', async (db, meta) => {
    const org = await organizationFor(db, meta.installation_id, session.installationId)
    if (org.id !== session.organizationId) throw new IncompatibleDatabase()
    await audit(db, org.id, { action: 'session.logout', actor_id: session.userId })
  })
}
