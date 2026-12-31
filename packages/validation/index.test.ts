import { describe, expect, expectTypeOf, it } from 'vitest'
import type {
  AssetType,
  RecipientMode,
  RoleName,
  Rupiah,
  TransactionDirection,
  TransactionStatus,
  UUID,
} from '../domain'
import {
  assetTypeSchema,
  recipientModeSchema,
  roleNameSchema,
  rupiahSchema,
  transactionDirectionSchema,
  transactionStatusSchema,
  uuidSchema,
} from './index'

describe('UUID', () => {
  it('mempertahankan identitas lintas edisi', () => {
    const id = '55cfb22a-b5b4-4ff6-b55a-077df5fd458f'
    const parsed = uuidSchema.parse(id)
    expectTypeOf(parsed).toEqualTypeOf<UUID>()
    expect(parsed).toBe(id)
  })
  it.each(['', 'xyz', 42, null, '55cfb22a-b5b4-4ff6-b55a-077df5fd458g'])(
    'menolak ID yang tidak valid %j',
    (id) => {
      expect(uuidSchema.safeParse(id).success).toBe(false)
    },
  )
})

describe('nominal IDR', () => {
  it.each([1, 125_000, Number.MAX_SAFE_INTEGER])('menyimpan %i rupiah tanpa konversi', (amount) => {
    const parsed = rupiahSchema.parse(amount)
    expectTypeOf(parsed).toEqualTypeOf<Rupiah>()
    expect(parsed).toBe(amount)
  })
  it.each([
    0.01,
    999.5,
    -1.75,
    '1000.50',
    '1.000,50',
    '1000',
    null,
    true,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])('menolak pecahan, input nonnumerik, atau angka di luar batas aman (%s)', (value) => {
    expect(rupiahSchema.safeParse(value).success).toBe(false)
  })
})

describe('nilai domain bersama', () => {
  it('menerima dua arah transaksi', () => {
    expectTypeOf(transactionDirectionSchema.parse('receipt')).toEqualTypeOf<TransactionDirection>()
    expect(transactionDirectionSchema.parse('distribution')).toBe('distribution')
    expect(transactionDirectionSchema.safeParse('transfer').success).toBe(false)
  })
  it('mengenal pembatalan dan menolak status penghapusan', () => {
    expectTypeOf(transactionStatusSchema.parse('active')).toEqualTypeOf<TransactionStatus>()
    expect(transactionStatusSchema.parse('void')).toBe('void')
    expect(transactionStatusSchema.safeParse('deleted').success).toBe(false)
  })
  it('membedakan jenis aset dan satuan', () => {
    expectTypeOf(assetTypeSchema.parse('money')).toEqualTypeOf<AssetType>()
    expect(assetTypeSchema.parse('goods')).toBe('goods')
    expect(assetTypeSchema.parse('food')).toBe('food')
    expect(assetTypeSchema.safeParse('kg').success).toBe(false)
    expect(assetTypeSchema.safeParse('beras').success).toBe(false)
  })
  it('menerima penerima perorangan atau kelompok', () => {
    expectTypeOf(recipientModeSchema.parse('individual')).toEqualTypeOf<RecipientMode>()
    expect(recipientModeSchema.parse('group')).toBe('group')
    expect(recipientModeSchema.safeParse('other').success).toBe(false)
  })
  it('memuat tiga nama peran yang disetujui untuk kedua edisi', () => {
    expectTypeOf(roleNameSchema.parse('Admin')).toEqualTypeOf<RoleName>()
    expect(roleNameSchema.options).toEqual(['Superadmin', 'Admin', 'Staf/Panitia Amil'])
    expect(roleNameSchema.safeParse('Tamu').success).toBe(false)
  })
})
