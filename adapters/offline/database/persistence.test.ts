import { expect, it, vi } from 'vitest'
import { requestPersistence } from './persistence'

it('tidak meminta izin lagi bila penyimpanan sudah persisten', async () => {
  const persist = vi.fn()
  expect(await requestPersistence({ storage: { persisted: async () => true, persist } })).toBe(true)
  expect(persist).not.toHaveBeenCalled()
})

it('meminta penyimpanan persisten bila tersedia', async () => {
  const persist = vi.fn(async () => true)
  expect(await requestPersistence({ storage: { persisted: async () => false, persist } })).toBe(
    true,
  )
  expect(persist).toHaveBeenCalledOnce()
})

it('tidak menyatakan penyimpanan persisten jika ditolak, gagal, atau tidak didukung', async () => {
  expect(await requestPersistence({})).toBe(false)
  expect(await requestPersistence({ storage: { persist: async () => false } })).toBe(false)
  expect(
    await requestPersistence({ storage: { persist: async () => Promise.reject(new Error()) } }),
  ).toBe(false)
  expect(
    await requestPersistence({
      get storage(): StorageManager {
        throw new Error('ditolak')
      },
    }),
  ).toBe(false)
})
