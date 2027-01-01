import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { AccessDenied } from '../../packages/application/offlineSettings'
import type { OperationalPermission } from '../../packages/domain/offlinePermissions'
import { readProfile, readSettings, saveSettings } from '../../adapters/offline/database/settings'
import { useSession } from './session'

export const labels: Record<OperationalPermission, string> = {
  'receipt.create': 'Catat penerimaan',
  'distribution.create': 'Catat penyaluran',
  'transaction.void': 'Batalkan transaksi',
  'report.view': 'Lihat laporan',
  'backup.export': 'Ekspor data',
}

export { readSettings, saveSettings }
export type { SettingsSnapshot } from '../../adapters/offline/database/settings'

export type OfflineProfile = Awaited<ReturnType<typeof readProfile>>

export function useProfile(onLocked: (message: string) => void) {
  const session = useSession()
  const profile = shallowRef<OfflineProfile>()
  const channel =
    typeof BroadcastChannel === 'function'
      ? new BroadcastChannel('ziswaf-offline-settings')
      : undefined
  let request = 0

  async function refresh() {
    const current = session.current
    if (!current) return
    const id = ++request
    try {
      const result = await readProfile(current)
      if (session.current === current && id === request) profile.value = result
    } catch (error) {
      if (session.current !== current || id !== request) return
      session.clear()
      onLocked(
        error instanceof AccessDenied
          ? 'Akses akun berubah. Silakan masuk kembali.'
          : 'Gagal memeriksa hak akses. Periksa penyimpanan perangkat dan versi aplikasi.',
      )
    }
  }
  function changed() {
    // Kirim tanda perubahan saja. Tiap tab membaca ulang aksesnya sendiri dari database.
    channel?.postMessage('changed')
    void refresh()
  }
  watch(
    () => session.current,
    () => {
      profile.value = undefined
      void refresh()
    },
    { immediate: true, flush: 'sync' },
  )
  channel?.addEventListener('message', refresh)
  function whenVisible() {
    if (document.visibilityState === 'visible') void refresh()
  }
  document.addEventListener('visibilitychange', whenVisible)
  window.addEventListener('focus', refresh)
  onBeforeUnmount(() => {
    request++
    channel?.close()
    document.removeEventListener('visibilitychange', whenVisible)
    window.removeEventListener('focus', refresh)
  })
  return { profile, changed, refresh }
}
