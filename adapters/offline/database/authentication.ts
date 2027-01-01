import type { Dexie } from 'dexie'
import {
  activeUserSchema,
  loginOffline,
  type OfflineSession,
} from '../../../packages/application/loginOffline'
import { AccessDenied, checkActor } from '../../../packages/application/offlineSettings'
import type { UUID } from '../../../packages/domain'
import { uuidSchema } from '../../../packages/validation'
import { sameCredential, validCredential, verifyPassword } from '../auth/credential'
import { readRegistration } from './registration'
import { IncompatibleDatabase, withInstallation } from './schema'

// Hanya objek sesi dari login yang lulus audit di tab ini yang diterima.
const sessions = new WeakSet<OfflineSession>()

export function forgetSession(session: OfflineSession) {
  sessions.delete(session)
}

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

export async function requireActor(db: Dexie, installationId: UUID, session: OfflineSession) {
  if (!sessions.has(session)) throw new AccessDenied()
  const organization = await organizationFor(db, installationId, session.installationId)
  const result = activeUserSchema.safeParse(await db.table('users').get(session.userId))
  if (
    organization.id !== session.organizationId ||
    !result.success ||
    !validCredential(await db.table('local_credentials').get(session.userId))
  )
    throw new AccessDenied()
  checkActor(session, result.data)
  return { actor: result.data, organization }
}

export async function authenticate(installationId: UUID, input: unknown, signal?: AbortSignal) {
  const result = await loginOffline<Candidate>(input, {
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
          current.user.role !== verified.user.role ||
          current.user.access_revision !== verified.user.access_revision ||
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
          ...(current.user.access_revision ? { accessRevision: current.user.access_revision } : {}),
        }
      }),
  })
  signal?.throwIfAborted()
  if (result.status === 'authenticated') sessions.add(Object.freeze(result.session))
  return result
}

export function recordLogout(session: OfflineSession) {
  if (!sessions.delete(session)) throw new AccessDenied()
  return withInstallation('rw', async (db, meta) => {
    const org = await organizationFor(db, meta.installation_id, session.installationId)
    if (org.id !== session.organizationId) throw new IncompatibleDatabase()
    await audit(db, org.id, { action: 'session.logout', actor_id: session.userId })
  })
}
