import { Dexie, type Table } from 'dexie'
import { z } from 'zod'
import type { UUID } from '../../../packages/domain'
import { uuidSchema } from '../../../packages/validation'

export const databaseName = 'exposia-ziswaf-offline'
export const schemaVersion = 3

// Versi 1 merupakan dasar migrasi internal. Tahap 3.2 belum memakai IndexedDB.
const baseStores = {
  users: 'id',
  parties: 'id',
  categories: 'id',
  transactions: 'id',
  transaction_items: 'id',
  recipient_groups: 'id',
  settings: 'id',
  audit_logs: 'id',
  app_meta: 'installation_id',
} as const

interface Installation {
  installation_id: UUID
  schema_version: number
}

export class IncompatibleDatabase extends Error {}

async function readInstallation(table: Table<Installation, UUID>, version: number) {
  const records = await table.limit(2).toArray()
  const result = z
    .object({ installation_id: uuidSchema, schema_version: z.literal(version) })
    .safeParse(records[0])
  if (records.length !== 1 || !result.success) throw new IncompatibleDatabase()
  return result.data
}

// Dexie 4 dapat mencoba membuka versi yang lebih baru atau menambal skema otomatis.
// Hanya izinkan pembukaan sesuai versi yang dideklarasikan dan jalur migrasi yang dikenal.
function versionedStorage(factory: IDBFactory, allowCreate: boolean) {
  return {
    databases: factory.databases?.bind(factory),
    open(name: string, version?: number) {
      if (name !== databaseName) return factory.open(name, version)
      // Nomor versi native IndexedDB adalah sepuluh kali versi Dexie.
      if (version !== schemaVersion * 10) throw new IncompatibleDatabase()
      const request = factory.open(name, version)
      request.addEventListener('upgradeneeded', (event) => {
        // Batalkan sebelum Dexie membuat tabel ketika instalasi sudah hilang.
        if (event.oldVersion === 0 && allowCreate) return
        const stores = request.result.objectStoreNames
        const known =
          (event.oldVersion === 10 || event.oldVersion === 20) &&
          stores.length === Object.keys(baseStores).length &&
          Object.keys(baseStores).every((key) => stores.contains(key))
        if (!allowCreate || !known) {
          event.stopImmediatePropagation()
          request.transaction?.abort()
        }
      })
      return request
    },
  }
}

function createDatabase(allowCreate: boolean) {
  const db = new Dexie(databaseName, {
    autoOpen: false,
    indexedDB: versionedStorage(indexedDB, allowCreate),
  })
  db.version(1).stores(baseStores)
  db.version(2)
    .stores({
      transactions:
        'id, transaction_date, category_id, party_id, recipient_group_id, [direction+transaction_date], [status+transaction_date]',
      transaction_items: 'id, transaction_id, asset_type',
    })
    .upgrade(async (tx) => {
      const meta = tx.table<Installation, UUID>('app_meta')
      const previous = await readInstallation(meta, 1)
      await meta.update(previous.installation_id, { schema_version: 2 })
    })

  db.version(3)
    .stores({
      users: 'id, &username_key',
      settings: 'id, &key',
      local_credentials: 'user_id',
    })
    .upgrade(async (tx) => {
      const meta = tx.table<Installation, UUID>('app_meta')
      const previous = await readInstallation(meta, 2)
      await meta.update(previous.installation_id, { schema_version: 3 })
    })

  // Instalasi baru langsung memakai skema terakhir. Jangan menimpa identitas saat dibuka lagi.
  db.on('populate', async (tx) => {
    await tx.table<Installation, UUID>('app_meta').add({
      installation_id: uuidSchema.parse(crypto.randomUUID()),
      schema_version: schemaVersion,
    })
  })
  return db
}

// Verifikasi metadata dan operasi dijalankan pada satu snapshot, termasuk saat dua tab berlomba.
export async function withInstallation<T>(
  mode: 'open' | 'r' | 'rw',
  operation: (db: Dexie, installation: Installation) => Promise<T>,
  onBlocked?: () => void,
): Promise<T> {
  // Hanya pemeriksaan awal boleh menyiapkan instalasi baru.
  const db = createDatabase(mode === 'open')
  if (onBlocked) db.on('blocked', onBlocked)
  try {
    await db.open()
    return await db.transaction(mode === 'open' ? 'r' : mode, db.tables, async () => {
      const meta = await readInstallation(db.table<Installation, UUID>('app_meta'), schemaVersion)
      return operation(db, meta)
    })
  } finally {
    db.close()
  }
}
