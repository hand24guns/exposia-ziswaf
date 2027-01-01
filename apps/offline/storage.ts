import { ref } from 'vue'
import { IncompatibleDatabase, prepareDatabase } from '../../adapters/offline/database/schema'
import { requestPersistence } from '../../adapters/offline/database/persistence'

export const storageState = ref<
  'checking' | 'ready' | 'blocked' | 'incompatible' | 'storage-error'
>('checking')
export const persistent = ref<boolean>()

export async function prepareStorage() {
  storageState.value = 'checking'
  try {
    await prepareDatabase(() => {
      storageState.value = 'blocked'
    })
    storageState.value = 'ready'
  } catch (error) {
    storageState.value = error instanceof IncompatibleDatabase ? 'incompatible' : 'storage-error'
    return
  }
  // Izin ini opsional. Keputusan browser tidak perlu menunda pembukaan halaman.
  persistent.value = await requestPersistence(navigator)
}
