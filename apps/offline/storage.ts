import { ref } from 'vue'
import { IncompatibleDatabase } from '../../adapters/offline/database/schema'
import {
  inspectRegistration,
  registerInstallation,
} from '../../adapters/offline/database/registration'
import { requestPersistence } from '../../adapters/offline/database/persistence'
import type { RegistrationForm } from '../../packages/validation/registration'

export const storageState = ref<
  'checking' | 'ready' | 'blocked' | 'incompatible' | 'storage-error'
>('checking')
export const persistent = ref<boolean>()
export const justRegistered = ref(false)
export const registration = ref<Awaited<ReturnType<typeof inspectRegistration>>>()

export async function prepareStorage() {
  storageState.value = 'checking'
  try {
    registration.value = await inspectRegistration(() => {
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

export async function register(input: RegistrationForm) {
  const current = registration.value
  if (storageState.value !== 'ready' || current?.state !== 'empty') {
    throw new IncompatibleDatabase()
  }
  try {
    const result = await registerInstallation(current.installationId, input)
    if (result.status !== 'invalid') {
      justRegistered.value = result.status === 'created'
      current.state = 'registered'
    }
    return result
  } catch (error) {
    if (error instanceof IncompatibleDatabase) storageState.value = 'incompatible'
    throw error
  }
}
