import { expect, it } from 'vitest'
import { categories } from '../domain/categories'
import { categorySnapshot } from './categories'
import { settingsChangeSchema } from './offlineSettings'

const revision = crypto.randomUUID()
const rows = categories.map(({ id }) => ({
  id,
  is_active: true,
  revision,
  updated_at: new Date().toISOString(),
}))

it('menolak data yang tidak lengkap, kategori asing, duplikat, dan revisi campuran', () => {
  const first = rows[0]!
  const rest = rows.slice(1)
  for (const changed of [
    rest,
    [...rows, first],
    [...rest, rest[0]],
    [...rest, { ...first, revision: crypto.randomUUID() }],
    [...rest, { ...first, is_active: 'false' }],
    [...rest, { ...first, id: crypto.randomUUID() }],
    [...rest, { ...first, name: 'Kategori lain' }],
    [...rest, { ...first, updated_at: 'kemarin' }],
  ]) {
    expect(categorySnapshot(changed)).toBeNull()
  }
})

it('menerima hanya enam status boolean tanpa opsi untuk mengganti identitas atau jenis aset', () => {
  const { active } = categorySnapshot(rows)!
  const change = { kind: 'categories', active, revision }
  expect(settingsChangeSchema.parse(change)).toEqual(change)
  for (const patch of [
    { active: {} },
    { active: { ...active, [rows[0]!.id]: 0 } },
    { active: { ...active, [crypto.randomUUID()]: false } },
    { revision: '1' },
    { name: 'Uji' },
    { assets: ['money'] },
  ]) {
    expect(settingsChangeSchema.safeParse({ ...change, ...patch }).success).toBe(false)
  }
})
