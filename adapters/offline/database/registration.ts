import type { Dexie } from 'dexie'
import {
  registerOffline,
  type InitialRegistration,
} from '../../../packages/application/registerOffline'
import type { UUID } from '../../../packages/domain'
import { uuidSchema } from '../../../packages/validation'
import { deriveCredential } from '../auth/credential'
import { IncompatibleDatabase, withInstallation } from './schema'

type Records = InitialRegistration<Awaited<ReturnType<typeof deriveCredential>>>

export async function readRegistration(db: Dexie) {
  const organization = await db
    .table<Records['organization']>('settings')
    .where('key')
    .equals('organization')
    .first()
  if (organization) {
    const creator = uuidSchema.safeParse(organization.created_by)
    if (
      !uuidSchema.safeParse(organization.id).success ||
      !creator.success ||
      typeof organization.name !== 'string' ||
      !organization.name.trim()
    )
      return { state: 'incomplete' } as const
    const user = await db.table('users').get(creator.data)
    const credentials = await db
      .table('local_credentials')
      .where('user_id')
      .equals(creator.data)
      .count()
    return user && credentials === 1
      ? ({ state: 'registered', organization } as const)
      : ({ state: 'incomplete' } as const)
  }
  // Jangan memberi akun baru akses ke data lama jika penanda organisasi hilang.
  for (const table of db.tables) {
    if (table.name !== 'app_meta' && (await table.count()) > 0)
      return { state: 'incomplete' } as const
  }
  return { state: 'empty' } as const
}

export function inspectRegistration(onBlocked?: () => void) {
  return withInstallation(
    'open',
    async (db, meta) => ({
      installationId: meta.installation_id,
      state: (await readRegistration(db)).state,
    }),
    onBlocked,
  )
}

export function registerInstallation(installationId: UUID, input: unknown) {
  return registerOffline(input, {
    deriveCredential,
    save: (records) =>
      withInstallation('rw', async (db, meta) => {
        // Periksa lagi setelah derivasi, di dalam transaksi tulis yang mengunci semua tabel.
        if (meta.installation_id !== installationId) throw new IncompatibleDatabase()
        const { state } = await readRegistration(db)
        if (state === 'incomplete') throw new IncompatibleDatabase()
        if (state === 'registered') return 'already-registered' as const

        await db.table('settings').add(records.organization)
        await db.table('users').add(records.user)
        await db.table('local_credentials').add({ user_id: records.user.id, ...records.credential })
        await db.table('audit_logs').add(records.audit)
        return 'created' as const
      }),
  })
}
