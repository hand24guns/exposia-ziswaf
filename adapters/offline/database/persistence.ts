type StorageAccess = Partial<Pick<StorageManager, 'persisted' | 'persist'>>

// Penolakan izin penyimpanan persisten tidak menghalangi akses ke IndexedDB.
export async function requestPersistence(device: { storage?: StorageAccess }): Promise<boolean> {
  try {
    const storage = device.storage
    if (await storage?.persisted?.()) return true
    return (await storage?.persist?.()) === true
  } catch {
    return false
  }
}
