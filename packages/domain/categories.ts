import type { AssetType } from './index'

// Identitas tetap lintas instalasi. Beras adalah barang khusus, bukan jenis aset baru.
interface AssetOption {
  type: AssetType
  label: string
  itemName?: string
}

const money: AssetOption = { type: 'money', label: 'Uang' }
const rice: AssetOption = { type: 'goods', label: 'Beras', itemName: 'beras' }
const goods: AssetOption = { type: 'goods', label: 'Barang' }
const food: AssetOption = { type: 'food', label: 'Paket makanan' }

export const categories = [
  { id: '2a8b4714-4eab-4151-ae46-91cb96195041', name: 'Zakat fitrah', assets: [rice, money] },
  { id: '74e24057-441f-4fe4-9724-3af81acb0887', name: 'Zakat mal', assets: [money] },
  { id: '8601ce97-73f7-4858-8381-981cf222ae4b', name: 'Infak', assets: [money] },
  { id: '2b21eb42-ccc8-402a-aea2-2b0044a307a3', name: 'Sedekah', assets: [money] },
  { id: 'e366fd3d-d1cb-4170-8247-9f0c36c0afcb', name: 'Wakaf', assets: [goods] },
  { id: '41a0e7dd-2511-4a11-b170-319b1b7fdb1c', name: 'Fidyah', assets: [money, food] },
] as const

export type CategoryId = (typeof categories)[number]['id']
export type CategoryStates = Record<CategoryId, boolean>

// Hanya untuk kecocokan aset pada pencatatan baru. Riwayat tetap memakai katalog lengkap.
export function canRecordAsset(
  active: CategoryStates,
  categoryId: string,
  item: { asset_type: AssetType; item_name?: string | null },
) {
  const category = categories.find(({ id }) => id === categoryId)
  if (!category || active[category.id] !== true) return false
  const option = category.assets.find(({ type }) => type === item.asset_type)
  if (!option) return false
  if (option.type === 'money') return true
  const name = typeof item.item_name === 'string' && item.item_name.trim()
  return !!name && (!option.itemName || name.toLowerCase() === option.itemName)
}
