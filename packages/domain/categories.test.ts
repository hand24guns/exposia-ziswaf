import { expect, it } from 'vitest'
import { uuidSchema } from '../validation'
import { categorySnapshot } from '../validation/categories'
import { canRecordAsset, categories } from './categories'

const active = categorySnapshot([])!.active
const money = { asset_type: 'money' } as const
const rice = { asset_type: 'goods', item_name: ' Beras ' } as const
const goods = { asset_type: 'goods', item_name: 'Lemari' } as const
const food = { asset_type: 'food', item_name: 'Paket nasi' } as const

it('memakai enam UUID unik dan menyediakan semua kategori saat belum ada pengaturan', () => {
  const ids = categories.map(({ id }) => uuidSchema.parse(id))
  expect(new Set(ids).size).toBe(6)
  expect(Object.keys(active)).toEqual(ids)
  expect(Object.values(active)).toEqual([true, true, true, true, true, true])
})

it.each([
  ['Zakat fitrah', [true, true, false, false]],
  ['Zakat mal', [true, false, false, false]],
  ['Infak', [true, false, false, false]],
  ['Sedekah', [true, false, false, false]],
  ['Wakaf', [false, true, true, false]],
  ['Fidyah', [true, false, false, true]],
] as const)('memeriksa uang, beras, barang lain dan makanan untuk %s', (name, allowed) => {
  const { id } = categories.find((category) => category.name === name)!
  const items = [money, rice, goods, food]
  expect(items.map((item) => canRecordAsset(active, id, item))).toEqual(allowed)
  const disabled = { ...active, [id]: false }
  expect(items.some((item) => canRecordAsset(disabled, id, item))).toBe(false)
})

it('menolak kategori asing dan aset nonuang yang tidak teridentifikasi', () => {
  expect(canRecordAsset(active, crypto.randomUUID(), money)).toBe(false)
  for (const { id } of categories) {
    expect(canRecordAsset(active, id, { asset_type: 'goods', item_name: ' ' })).toBe(false)
    expect(canRecordAsset(active, id, { asset_type: 'food' })).toBe(false)
  }
})
