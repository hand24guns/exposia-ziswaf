import { computed, ref, shallowRef } from 'vue'
import { prepareStorage, storageState } from './storage'

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const device = navigator as Navigator & {
  install?: () => Promise<unknown>
  standalone?: boolean
}
const display = matchMedia('(display-mode: standalone)')
const prompt = shallowRef<InstallPrompt>()
export const connected = ref(navigator.onLine)
export const installed = ref(display.matches || device.standalone === true)
export const busy = ref(false)
export const canInstall = computed(() => !!prompt.value || typeof device.install === 'function')
const shellState = ref<'checking' | 'ready' | 'error' | 'unsupported' | 'dev'>('checking')

// Berkas yang lengkap belum menjamin database lokal bisa dibuka.
export const state = computed(() => {
  if (shellState.value === 'unsupported' || shellState.value === 'error') return shellState.value
  return storageState.value === 'ready' ? shellState.value : storageState.value
})

function markInstalled() {
  installed.value = true
  prompt.value = undefined
}

// Simpan kesempatan memasang sampai pengguna sendiri menekan tombol.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  prompt.value = event as InstallPrompt
})
window.addEventListener('appinstalled', markInstalled)
display.addEventListener('change', () => {
  if (display.matches) markInstalled()
})
window.addEventListener('online', () => {
  connected.value = true
})
window.addEventListener('offline', () => {
  connected.value = false
})

export async function install(showGuide: () => void) {
  if (busy.value) return
  const invitation = prompt.value
  busy.value = true
  try {
    if (invitation) {
      prompt.value = undefined
      // appinstalled mengonfirmasi pemasangan di browser yang mendukungnya.
      await invitation.prompt()
    } else if (device.install) {
      await device.install()
      markInstalled()
    } else {
      showGuide()
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) showGuide()
  } finally {
    busy.value = false
  }
}

let pending: MessagePort | undefined
let timeout: number | undefined
function finish(result: 'error' | 'ready') {
  clearTimeout(timeout)
  pending?.close()
  pending = undefined
  shellState.value = result
}

function verify(repair = false) {
  const worker = navigator.serviceWorker.controller
  if (!worker) return
  pending?.close()
  const { port1, port2 } = new MessageChannel()
  pending = port1
  port1.onmessage = (event) => {
    if (pending === port1) finish(event.data === true ? 'ready' : 'error')
  }
  worker.postMessage({ type: 'CHECK_SHELL', repair }, [port2])
}

export async function prepare(repair = false) {
  if (import.meta.env.DEV) {
    shellState.value = 'dev'
    return
  }
  if (!window.isSecureContext || !('serviceWorker' in navigator) || !('caches' in window)) {
    shellState.value = 'unsupported'
    return
  }
  shellState.value = 'checking'
  clearTimeout(timeout)
  timeout = window.setTimeout(() => finish('error'), 25000)
  try {
    // Aplikasi yang dibuka ulang tidak harus menghubungi server sebelum siap.
    if (navigator.serviceWorker.controller) verify(repair)
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
    const worker = registration.installing
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !navigator.serviceWorker.controller) finish('error')
    })
    if (shellState.value === 'checking' && !pending) verify(repair)
  } catch {
    if (!pending && shellState.value === 'checking') finish('error')
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => verify())
}
void prepare()
if (shellState.value !== 'unsupported') void prepareStorage()
