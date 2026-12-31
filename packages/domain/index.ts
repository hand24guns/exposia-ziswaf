// Nilai skalar sudah melewati validasi di batas masuk aplikasi.
declare const uuid: unique symbol
declare const rupiah: unique symbol
export type UUID = string & { readonly [uuid]: true }
export type Rupiah = number & { readonly [rupiah]: true }

export const transactionDirections = ['receipt', 'distribution'] as const
export type TransactionDirection = (typeof transactionDirections)[number]

export const transactionStatuses = ['active', 'void'] as const
export type TransactionStatus = (typeof transactionStatuses)[number]

export const assetTypes = ['money', 'goods', 'food'] as const
export type AssetType = (typeof assetTypes)[number]

export const recipientModes = ['individual', 'group'] as const
export type RecipientMode = (typeof recipientModes)[number]

// Daftar nama untuk kedua edisi. Hak akses ditetapkan terpisah melalui master izin.
export const roleNames = ['Superadmin', 'Admin', 'Staf/Panitia Amil'] as const
export type RoleName = (typeof roleNames)[number]
