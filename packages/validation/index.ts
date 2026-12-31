import { z } from 'zod'
import {
  assetTypes,
  recipientModes,
  roleNames,
  transactionDirections,
  transactionStatuses,
  type Rupiah,
  type UUID,
} from '../domain'

export const uuidSchema = z.uuid().transform((id): UUID => id as UUID)

// z.int() hanya menerima bilangan bulat dalam batas presisi aman JavaScript.
// Validasi ini tidak mengubah input, membulatkan, atau menetapkan besaran zakat.
export const rupiahSchema = z
  .int({ error: 'Nominal harus berupa rupiah bulat dalam rentang bilangan bulat aman.' })
  .transform((amount): Rupiah => amount as Rupiah)

export const transactionDirectionSchema = z.enum(transactionDirections)
export const transactionStatusSchema = z.enum(transactionStatuses)
export const assetTypeSchema = z.enum(assetTypes)
export const recipientModeSchema = z.enum(recipientModes)
export const roleNameSchema = z.enum(roleNames)
