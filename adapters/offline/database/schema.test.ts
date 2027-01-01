import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, expect, it } from 'vitest'
import { uuidSchema } from '../../../packages/validation'
import { databaseName, IncompatibleDatabase, withInstallation, schemaVersion } from './schema'

// Spesifikasi terpisah agar perubahan deklarasi produksi tidak ikut mengubah fixture.
const v1 = {
  users: 'id',
  parties: 'id',
  categories: 'id',
  transactions: 'id',
  transaction_items: 'id',
  recipient_groups: 'id',
  settings: 'id',
  audit_logs: 'id',
  app_meta: 'installation_id',
}
const installation = { installation_id: crypto.randomUUID(), schema_version: 1 }
const transaction = {
  id: crypto.randomUUID(),
  status: 'void',
  transaction_date: '2026-12-01',
  void_reason: 'Pencatatan ganda',
}
const item = { id: crypto.randomUUID(), transaction_id: transaction.id, amount: 12000 }
const audit = { id: crypto.randomUUID() }
const prepare = () => withInstallation('open', async (_db, installation) => installation)

afterEach(async () => {
  await Dexie.delete(databaseName)
})

async function inspect(check: (db: Dexie) => Promise<void>) {
  // Buka tanpa mendeklarasikan versi agar pembacaan tidak menjalankan migrasi.
  const db = new Dexie(databaseName)
  try {
    await db.open()
    await check(db)
  } finally {
    db.close()
  }
}

async function seed(meta: { installation_id: string; schema_version: number } = installation) {
  const db = new Dexie(databaseName)
  db.version(1).stores(v1)
  try {
    await db.open()
    await db.table('app_meta').add(meta)
    await db.table('transactions').add(transaction)
    await db.table('transaction_items').add(item)
    await db.table('audit_logs').add(audit)
  } finally {
    db.close()
  }
}

it('membuat satu identitas instalasi dan sembilan tabel kosong walau dua tab dibuka bersamaan', async () => {
  const [first, otherTab] = await Promise.all([prepare(), prepare()])
  expect(first).toEqual(otherTab)
  expect(uuidSchema.parse(first.installation_id)).toBe(first.installation_id)
  expect(first.schema_version).toBe(schemaVersion)
  expect(await prepare()).toEqual(first)
  await inspect(async (db) => {
    expect(db.verno).toBe(3)
    expect(db.tables.map((table) => table.name).sort()).toEqual(
      [...Object.keys(v1), 'local_credentials'].sort(),
    )
    for (const table of db.tables) {
      expect(table.schema.primKey.auto).toBe(false)
      expect(await table.toArray()).toEqual(table.name === 'app_meta' ? [first] : [])
    }
  })
})

it('migrasi v1 melalui v2 ke v3 mempertahankan UUID, transaksi void, rincian, dan audit', async () => {
  await seed()
  const expected = { ...installation, schema_version: 3 }
  expect(await prepare()).toEqual(expected)
  expect(await prepare()).toEqual(expected)
  await inspect(async (db) => {
    expect(await db.table('app_meta').toArray()).toEqual([expected])
    const byStatus = db.table('transactions').where('[status+transaction_date]')
    expect(await byStatus.equals(['void', transaction.transaction_date]).toArray()).toEqual([
      transaction,
    ])
    const items = db.table('transaction_items').where('transaction_id')
    expect(await items.equals(transaction.id).toArray()).toEqual([item])
    expect(await db.table('audit_logs').toArray()).toEqual([audit])
  })
})

it('membatalkan perubahan indeks dan versi jika metadata lama tidak valid', async () => {
  const corrupt = { ...installation, installation_id: 'invalid' }
  await seed(corrupt)
  await expect(prepare()).rejects.toThrow()
  await inspect(async (db) => {
    expect(db.verno).toBe(1)
    expect(db.table('transaction_items').schema.indexes).toHaveLength(0)
    expect(await db.table('app_meta').toArray()).toEqual([corrupt])
    expect(await db.table('transactions').toArray()).toEqual([transaction])
    expect(await db.table('transaction_items').toArray()).toEqual([item])
    expect(await db.table('audit_logs').toArray()).toEqual([audit])
  })
})

it('menolak versi lebih baru tanpa menambahkan atau menghapus tabel', async () => {
  const db = new Dexie(databaseName)
  db.version(4).stores({ future: 'id' })
  try {
    await db.table('future').add(audit)
  } finally {
    db.close()
  }
  await expect(prepare()).rejects.toBeInstanceOf(IncompatibleDatabase)
  await inspect(async (current) => {
    expect(current.verno).toBe(4)
    expect(current.tables.map((table) => table.name)).toEqual(['future'])
    expect(await current.table('future').toArray()).toEqual([audit])
  })
})

it('menolak migrasi jika ada tabel yang tidak dikenal pada v1', async () => {
  const db = new Dexie(databaseName)
  db.version(1).stores({ ...v1, other: 'id' })
  try {
    await db.table('app_meta').add(installation)
    await db.table('other').add(audit)
  } finally {
    db.close()
  }
  await expect(prepare()).rejects.toThrow()
  await inspect(async (current) => {
    expect(current.verno).toBe(1)
    expect(await current.table('other').toArray()).toEqual([audit])
  })
})

it('tidak membuat identitas pengganti jika metadata instalasi hilang', async () => {
  await prepare()
  await inspect(async (db) => {
    await db.table('app_meta').clear()
    await db.table('transactions').add(transaction)
  })
  await expect(prepare()).rejects.toBeInstanceOf(IncompatibleDatabase)
  await inspect(async (db) => {
    expect(await db.table('app_meta').count()).toBe(0)
    expect(await db.table('transactions').toArray()).toEqual([transaction])
  })
})

it('membatalkan seluruh penulisan jika satu item gagal disimpan', async () => {
  await prepare()
  await inspect(async (db) => {
    const transactions = db.table('transactions')
    const items = db.table('transaction_items')
    const logs = db.table('audit_logs')
    const write = db.transaction('rw', transactions, items, logs, async () => {
      await transactions.add(transaction)
      await logs.add(audit)
      await items.add(item)
      await items.add(item)
    })
    await expect(write).rejects.toMatchObject({ name: 'ConstraintError' })
    expect(await transactions.count()).toBe(0)
    expect(await items.count()).toBe(0)
    expect(await logs.count()).toBe(0)
  })
})

it('menolak dua identitas instalasi tanpa memilih atau menimpa salah satunya', async () => {
  const first = await prepare()
  const second = { ...first, installation_id: crypto.randomUUID() }
  await inspect(async (db) => {
    await db.table('app_meta').add(second)
  })
  await expect(prepare()).rejects.toBeInstanceOf(IncompatibleDatabase)
  await inspect(async (db) => {
    expect(await db.table('app_meta').toArray()).toEqual(expect.arrayContaining([first, second]))
  })
})

async function seedV2(version: number) {
  const db = new Dexie(databaseName)
  db.version(2).stores({
    ...v1,
    transactions:
      'id, transaction_date, category_id, party_id, recipient_group_id, [direction+transaction_date], [status+transaction_date]',
    transaction_items: 'id, transaction_id, asset_type',
  })
  try {
    await db.table('app_meta').add({ ...installation, schema_version: version })
    await db.table('transactions').add(transaction)
    await db.table('transaction_items').add(item)
    await db.table('audit_logs').add(audit)
  } finally {
    db.close()
  }
}

it('migrasi dari Tahap 3.3 menjaga data tanpa membuat akun atau kredensial', async () => {
  await seedV2(2)
  expect(await prepare()).toEqual({ ...installation, schema_version: 3 })
  await inspect(async (db) => {
    expect(await db.table('transactions').get(transaction.id)).toEqual(transaction)
    expect(await db.table('transaction_items').get(item.id)).toEqual(item)
    expect(await db.table('audit_logs').get(audit.id)).toEqual(audit)
    expect(await db.table('users').count()).toBe(0)
    expect(await db.table('local_credentials').count()).toBe(0)
    expect(db.table('users').schema.idxByName.username_key?.unique).toBe(true)
    expect(db.table('settings').schema.idxByName.key?.unique).toBe(true)
  })
})

it('gagal migrasi v2 membatalkan indeks dan tabel baru tanpa menghapus data', async () => {
  await seedV2(1)
  await expect(prepare()).rejects.toThrow()
  await inspect(async (db) => {
    expect(db.verno).toBe(2)
    expect(db.tables.map((table) => table.name)).not.toContain('local_credentials')
    expect(db.table('users').schema.indexes).toHaveLength(0)
    expect(db.table('settings').schema.indexes).toHaveLength(0)
    expect(await db.table('app_meta').toArray()).toEqual([installation])
    expect(await db.table('transactions').get(transaction.id)).toEqual(transaction)
    expect(await db.table('audit_logs').get(audit.id)).toEqual(audit)
  })
})
