import { z } from 'zod'
import { categories } from '../domain/categories'
import { uuidSchema } from './index'

const categoryId = z.enum(categories.map(({ id }) => id))

// Semua status harus dikirim. Kunci yang hilang tidak berarti kategori dinonaktifkan.
export const categoryStatesSchema = z.record(categoryId, z.boolean())

const categoryRows = z
  .array(
    z.strictObject({
      id: categoryId,
      is_active: z.boolean(),
      revision: uuidSchema,
      updated_at: z.iso.datetime(),
    }),
  )
  .length(categories.length)
  .refine((rows) => rows.every((row) => row.revision === rows[0]?.revision))

export function categorySnapshot(rows: unknown[]) {
  // Instalasi baru atau versi 3.7 belum pernah menyimpan pengaturan kategori.
  if (rows.length === 0) {
    const active = categoryStatesSchema.parse(
      Object.fromEntries(categories.map(({ id }) => [id, true])),
    )
    return { revision: null, active }
  }
  const parsed = categoryRows.safeParse(rows)
  if (!parsed.success) return null
  const states = categoryStatesSchema.safeParse(
    Object.fromEntries(parsed.data.map((row) => [row.id, row.is_active])),
  )
  if (!states.success) return null
  return { revision: parsed.data[0]!.revision, active: states.data }
}
