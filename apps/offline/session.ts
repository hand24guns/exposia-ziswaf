import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import {
  authenticate,
  forgetSession,
  recordLogout,
} from '../../adapters/offline/database/authentication'
import { IncompatibleDatabase } from '../../adapters/offline/database/schema'
import type { LoginForm, OfflineSession } from '../../packages/application/loginOffline'
import { justRegistered, registration, storageState } from './storage'

// Isian rahasia tidak melewati state atau argumen action Pinia.
export async function signIn(input: LoginForm, signal: AbortSignal) {
  const installation = registration.value
  if (storageState.value !== 'ready' || installation?.state !== 'registered') {
    throw new IncompatibleDatabase()
  }
  try {
    const result = await authenticate(installation.installationId, input, signal)
    signal.throwIfAborted()
    if (result.status === 'authenticated') {
      justRegistered.value = false
      useSession().current = result.session
    }
    return result
  } catch (error) {
    if (!signal.aborted && error instanceof IncompatibleDatabase)
      storageState.value = 'incompatible'
    throw error
  }
}

export const useSession = defineStore('offline-session', () => {
  const current = shallowRef<OfflineSession>()

  function clear() {
    if (current.value) forgetSession(current.value)
    current.value = undefined
  }

  async function signOut() {
    const session = current.value
    // Selalu kunci layar lebih dulu, sekalipun catatan audit gagal disimpan.
    current.value = undefined
    if (session) await recordLogout(session)
  }

  return { current, clear, signOut }
})
