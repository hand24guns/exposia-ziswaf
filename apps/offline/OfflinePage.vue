<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { guides } from '../../packages/shared-ui/installation'
import { busy, canInstall, connected, installed, install, prepare, state } from './pwa'
import { persistent, registration } from './storage'
import { useSession } from './session'
import AccountPanel from './AccountPanel.vue'
import RegistrationForm from './RegistrationForm.vue'
import MosqueHorizon from './MosqueHorizon.vue'
import download from 'bootstrap-icons/icons/download.svg'
import reload from 'bootstrap-icons/icons/arrow-clockwise.svg'
import close from 'bootstrap-icons/icons/x-lg.svg'
import wifi from 'bootstrap-icons/icons/wifi.svg'
import wifiOff from 'bootstrap-icons/icons/wifi-off.svg'
import success from 'bootstrap-icons/icons/check-circle-fill.svg'
import alert from 'bootstrap-icons/icons/exclamation-circle-fill.svg'

const session = useSession()
const help = useTemplateRef('help')
const heading = useTemplateRef('heading')
const router = useRouter()
const route = useRoute()
const ready = computed(() => state.value === 'ready' || state.value === 'dev')
const registered = computed(() => ready.value && registration.value?.state === 'registered')
const canRegister = computed(() => ready.value && registration.value?.state === 'empty')
// Tampilan formulir dilepas begitu status berubah, jadi halaman induk yang mengatur navigasi.
watch(
  [() => route.name, () => registration.value?.state],
  ([name, status]) => {
    if (name === 'register' && status && status !== 'empty') void backToStart()
  },
  { immediate: true },
)

async function backToStart() {
  await router.replace('/')
  await nextTick()
  heading.value?.focus()
  window.scrollTo(0, 0)
}

const origin = location.origin
const ios =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const device = ref(
  ios ? 'iPhone dan iPad' : /Android/i.test(navigator.userAgent) ? 'Android' : 'Komputer',
)
const steps = [
  ['Buka dari ikon', 'Setelah memasang, buka ZISWAF saat masih terhubung ke internet.'],
  [
    'Aktifkan mode pesawat',
    'Tunggu sampai aplikasi siap, lalu tutup aplikasi dan matikan juga Wi-Fi.',
  ],
  ['Buka kembali', 'Ketuk ikon ZISWAF. Pastikan status siap muncul lagi tanpa internet.'],
]
function showGuide() {
  help.value?.showModal()
}
function refresh() {
  location.reload()
}
</script>

<template>
  <RegistrationForm v-if="canRegister && route.name === 'register'" @cancel="backToStart" />
  <div v-else class="offline">
    <section
      :class="{ hero: !session.current, registered: registered && !session.current }"
      :aria-labelledby="session.current ? undefined : 'title'"
    >
      <div v-if="!session.current" class="copy">
        <p class="network">
          <img :src="connected ? wifi : wifiOff" alt="" width="19" height="19" />{{
            connected ? 'Jaringan tersedia' : 'Tanpa jaringan'
          }}
        </p>
        <h1 id="title" ref="heading" tabindex="-1">Edisi <em>Offline</em></h1>
        <p v-if="state === 'incompatible' || state === 'storage-error' || state === 'blocked'">
          Periksa penyimpanan di perangkat ini sebelum melanjutkan.
        </p>
        <p v-else-if="registered" class="session-note">
          Sesi hanya berlaku di tab ini. Masuk lagi setelah menutup atau memuat ulang aplikasi.
        </p>
        <p v-else-if="ready && registration?.state === 'incomplete'">
          Data lokal tidak lengkap. Pendaftaran dikunci untuk melindungi data yang ada. Jangan hapus
          data situs.
        </p>
        <p v-else-if="canRegister && installed">
          Daftarkan masjid atau lembaga dan buat akun pertama di perangkat ini.
        </p>
        <p v-else-if="!connected && state === 'ready'">
          Aplikasi dapat dibuka tanpa internet di perangkat ini.
        </p>
        <p v-else-if="installed">Buka ZISWAF langsung dari ikon aplikasi di perangkat ini.</p>
        <p v-else>Pasang ZISWAF, lalu buka dari ikon aplikasi untuk mendaftar.</p>
        <div v-if="state === 'error'" class="actions">
          <button class="primary" type="button" @click="prepare(true)">
            <img :src="reload" alt="" width="20" height="20" />Coba lagi
          </button>
        </div>
        <div v-else-if="state === 'storage-error' || state === 'incompatible'" class="actions">
          <button class="primary" type="button" @click="refresh">
            <img :src="reload" alt="" width="20" height="20" />Muat ulang
          </button>
        </div>
        <div v-else-if="!registered && (ready || state === 'checking')" class="actions">
          <RouterLink
            v-if="canRegister && (installed || !connected)"
            class="action-link primary"
            to="/daftar"
            >Daftar</RouterLink
          >
          <button
            v-if="installed || !connected"
            :class="canRegister ? 'manual' : 'primary'"
            type="button"
            :disabled="state !== 'ready'"
            @click="refresh"
          >
            <img :src="reload" alt="" width="20" height="20" />Muat ulang
          </button>
          <template v-else>
            <button
              class="primary"
              type="button"
              :disabled="busy || state !== 'ready'"
              @click="install(showGuide)"
            >
              <img :src="download" alt="" width="19" height="19" />
              {{ canInstall ? 'Pasang aplikasi' : 'Cara memasang' }}
            </button>
            <RouterLink v-if="canRegister" class="action-link secondary" to="/daftar"
              >Daftar</RouterLink
            >
            <button v-if="canInstall" type="button" class="manual" @click="showGuide">
              Panduan
            </button>
          </template>
        </div>
      </div>
      <MosqueHorizon v-if="!session.current" class="art" />
      <AccountPanel v-if="registered" class="panel" />
    </section>
    <div :class="{ 'device-info': session.current }">
      <div class="device-state">
        <div
          class="status"
          :class="{ warn: !['ready', 'checking', 'dev'].includes(state) }"
          role="status"
          aria-live="polite"
        >
          <span
            v-if="state === 'checking'"
            class="spinner-border spinner-border-sm"
            aria-hidden="true"
          ></span>
          <img v-else :src="state === 'ready' ? success : alert" width="21" height="21" alt="" />
          <span v-if="state === 'ready'">Siap digunakan tanpa internet</span>
          <span v-else-if="state === 'checking'">Memeriksa aplikasi dan penyimpanan lokal…</span>
          <span v-else-if="state === 'dev'"
            >Untuk menguji pemasangan, gunakan hasil build Offline.</span
          >
          <span v-else-if="state === 'unsupported'"
            >Buka halaman ini melalui HTTPS di Chrome atau Safari, lalu izinkan penyimpanan
            situs.</span
          >
          <span v-else-if="state === 'blocked'">
            Tutup tab atau jendela ZISWAF lain di perangkat ini. Pembaruan akan berlanjut otomatis.
          </span>
          <span v-else-if="state === 'incompatible'">
            Data lokal tidak cocok dengan versi aplikasi ini. Buka versi terbaru dan muat ulang.
            Jangan hapus data situs.
          </span>
          <span v-else-if="state === 'storage-error'">
            Penyimpanan lokal tidak bisa dibuka. Periksa izin penyimpanan situs dan ruang kosong,
            lalu muat ulang. Jangan hapus data situs.
          </span>
          <span v-else>
            Persiapan belum selesai. Periksa koneksi dan ruang penyimpanan, lalu coba lagi.
          </span>
        </div>
        <p v-if="state === 'ready' || state === 'dev'" class="storage-note">
          Penyimpanan lokal siap. Data bisa hilang jika data situs dihapus atau perangkat rusak.
          <span v-if="persistent === false"
            >Browser juga bisa menghapus data saat ruang menipis.</span
          >
        </p>
      </div>
      <div v-if="registered" class="utilities">
        <button
          v-if="installed || !connected"
          type="button"
          :aria-describedby="session.current ? 'session-reminder' : undefined"
          @click="refresh"
        >
          <img :src="reload" alt="" width="18" height="18" /> Muat ulang
        </button>
        <template v-else>
          <button type="button" :disabled="busy || state !== 'ready'" @click="install(showGuide)">
            <img :src="download" alt="" width="18" height="18" />
            {{ canInstall ? 'Pasang aplikasi' : 'Cara memasang' }}
          </button>
          <button v-if="canInstall" type="button" @click="showGuide">Panduan</button>
        </template>
      </div>
    </div>
    <section v-if="!registered" class="instructions" aria-labelledby="test-title">
      <h2 id="test-title">Uji tanpa internet</h2>
      <ol>
        <li v-for="([title, text], index) in steps" :key="title">
          <span aria-hidden="true">{{ index + 1 }}</span>
          <div>
            <h3>{{ title }}</h3>
            <p>{{ text }}</p>
          </div>
        </li>
      </ol>
    </section>
    <footer>
      <span v-if="session.current" id="session-reminder">
        Sesi berakhir saat aplikasi ditutup atau dimuat ulang. Keluar sebelum berganti petugas.
      </span>
      <span v-else>Pratinjau Offline. Pencatatan belum tersedia.</span>
      <span>{{ origin }}</span>
    </footer>
    <dialog ref="help" aria-labelledby="guide-title">
      <div class="d-flex justify-content-between align-items-center gap-2">
        <h2 id="guide-title">Cara memasang</h2>
        <button type="button" aria-label="Tutup panduan" @click="help?.close()">
          <img :src="close" alt="" width="18" height="18" />
        </button>
      </div>
      <p>Buka alamat ini langsung di browser perangkat Anda.</p>
      <details
        v-for="guide in guides"
        :key="guide.name"
        :open="device === guide.name"
        name="installation"
      >
        <summary>
          <img :src="guide.icon" alt="" width="20" height="20" /> {{ guide.name }} ·
          {{ guide.browser }}
        </summary>
        <ol>
          <li v-for="step in guide.steps" :key="step">{{ step }}</li>
          <li>
            Buka ZISWAF melalui ikon dan tunggu sampai muncul “Siap digunakan tanpa internet”.
          </li>
        </ol>
      </details>
      <small>Sudah terpasang? Cari ikon ZISWAF di daftar aplikasi.</small>
    </dialog>
  </div>
</template>

<style scoped>
.offline {
  --gold: #ffda97;
  --line: #d5e4da;
  max-width: 70rem;
  margin: auto;
  color: #093f37;
}
.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  background: linear-gradient(110deg, #073e39 5%, #07584c 80%, #096654);
  border-radius: 1.5rem;
  color: #fffef9;
}
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url('../landing/motif.svg') 0 0 / 76px;
  opacity: 0.11;
  mask-image: linear-gradient(to right, transparent, black);
  z-index: -2;
}
.copy {
  padding: clamp(2rem, 4.6vw, 4.3rem);
  padding-right: 0;
  width: 53%;
}
.network,
.actions,
.status,
button,
.action-link {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.network {
  color: #ccefe0;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  font-weight: 700;
  font-size: 0.73rem;
  margin-bottom: 1rem;
}
.network img {
  filter: brightness(0) invert(1);
}
h1 {
  font-size: clamp(3rem, 5.5vw, 4.85rem);
  font-weight: 700;
  letter-spacing: -0.055em;
  line-height: 1.06;
  margin: 0 0 0.85rem;
}
em {
  font-family: Georgia, serif;
  font-weight: 500;
  color: var(--gold);
}
.copy > p:not(.network) {
  font-size: clamp(1rem, 1.4vw, 1.19rem);
  max-width: 26rem;
  color: #e0f1e9;
  margin-bottom: 1.6rem;
  line-height: 1.56;
}
.art {
  width: 51%;
  position: absolute;
  bottom: -1px;
  right: 0;
  z-index: -1;
}
button,
.action-link {
  border: none;
  background: transparent;
  color: inherit;
  font-weight: 650;
  justify-content: center;
  min-height: 46px;
  min-width: 46px;
  padding: 0.65rem 0.9rem;
  border-radius: 0.85rem;
}
button:focus-visible,
summary:focus-visible {
  outline: 3px solid #cf8e29;
  outline-offset: 3px;
}
.action-link {
  text-decoration: none;
}
.secondary {
  box-shadow: inset 0 0 0 1px #b2d4c9;
  padding-inline: 1.45rem;
}
.secondary:hover {
  background: #ffffff15;
}
.actions {
  flex-wrap: wrap;
}
h1:focus {
  outline: none;
}
.hero .action-link:focus-visible,
.hero button:focus-visible {
  outline-color: white;
}
button:disabled {
  opacity: 0.7;
}
.primary {
  background: var(--gold);
  color: #083f37;
  padding: 0.85rem 1.35rem;
}
.primary:enabled:hover,
.action-link.primary:hover {
  background: #ffe5b7;
}
.manual {
  text-decoration: underline;
  text-underline-offset: 0.3em;
}
.status {
  margin-block: 1.4rem 0;
  font-size: 1rem;
  font-weight: 650;
  color: #08604d;
}
.status img,
.status span:first-child {
  flex-shrink: 0;
}
.status img {
  filter: brightness(0) saturate(100%) invert(32%) sepia(27%) saturate(1207%) hue-rotate(118deg)
    brightness(92%);
}
.status.warn {
  color: #8a3900;
}
.warn img {
  filter: none;
}
.storage-note {
  max-width: 52rem;
  color: #46605c;
  font-size: 0.92rem;
  margin: 0.45rem 0 0 calc(21px + 0.65rem);
}
.instructions {
  border: 1px solid var(--line);
  border-radius: 1.2rem;
  background: #fff;
  padding: clamp(1.3rem, 3.1vw, 2.35rem);
  margin-block: 1.7rem;
}
h2 {
  font-weight: 700;
  letter-spacing: -0.035em;
  font-size: clamp(1.35rem, 2vw, 1.65rem);
  margin: 0;
}
.instructions ol {
  list-style: none;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  margin: 1.55rem 0 0;
}
.instructions li {
  display: flex;
  gap: 0.9rem;
}
.instructions li > span {
  flex: 0 0 2rem;
  background: #e7f5ef;
  color: #006453;
  font-weight: 700;
  line-height: 2rem;
  height: 2rem;
  text-align: center;
  border-radius: 50%;
}
h3 {
  margin: 0.25rem 0 0.38rem;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
}
.instructions p,
dialog p,
dialog ol {
  color: #46605c;
  font-size: 0.956rem;
  line-height: 1.57;
  margin: 0;
}
footer {
  display: flex;
  gap: 0.7rem;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #506a64;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
dialog {
  color: inherit;
  background: #fffef9;
  width: min(31rem, 92%);
  max-height: 90dvh;
  padding: clamp(1.05rem, 4vw, 2rem);
  border: none;
  border-radius: 1.25rem;
  margin: auto;
}
dialog::backdrop {
  background: #012f29a8;
}
dialog p {
  margin: 0.55rem 0 1rem;
}
dialog details {
  border-top: 1px solid var(--line);
}
summary {
  padding: 1rem 0.15rem;
  font-weight: 650;
}
summary img {
  margin-inline: 0.25rem 0.35rem;
}
dialog li {
  margin: 0 0 0.75rem;
}
dialog small {
  display: block;
  margin-top: 0.85rem;
}
@media (max-width: 991.98px) {
  .instructions ol {
    grid-template-columns: 1fr;
    gap: 1.1rem;
  }
  .copy {
    width: 58%;
  }
  .art {
    width: 46%;
  }
}
@media (max-width: 767.98px) {
  .hero {
    flex-direction: column;
  }
  .copy {
    padding: 1.65rem 1.35rem 0;
    width: 100%;
  }
  .network {
    font-size: 0.66rem;
    margin-bottom: 0.8rem;
  }
  h1 {
    font-size: clamp(2.35rem, 10.9vw, 3.55rem);
  }
  .copy > p:not(.network) {
    margin-bottom: 1.1rem;
  }
  .actions {
    flex-wrap: wrap;
    gap: 0.55rem;
  }
  .primary {
    font-size: 0.95rem;
    padding: 0.72rem 1rem;
  }
  .manual {
    font-size: 0.9rem;
    padding-inline: 0.65rem;
  }
  .art {
    position: relative;
    align-self: flex-end;
    width: min(75%, 17rem);
    margin: 0.65rem 0 0 auto;
  }
  .instructions {
    margin-block: 1.22rem;
  }
  .instructions ol {
    margin: 1.05rem 0 0;
  }
  .instructions li {
    gap: 0.68rem;
  }
  .status {
    font-size: 0.93rem;
    margin-top: 1.15rem;
  }
}
@media (max-width: 359px) {
  .manual {
    padding-inline: 0.1rem;
  }
  .primary {
    padding-inline: 0.8rem;
  }
  .actions {
    gap: 0.55rem;
  }
  .copy {
    padding-inline: 1rem;
  }
}
.registered {
  display: grid;
  grid-template-columns: 46% 54%;
  align-items: stretch;
  box-shadow:
    0 0 0 1px #d9e7df,
    0 12px 32px #073d3509;
}
.registered .copy {
  padding: clamp(1.6rem, 3.8vw, 3.6rem);
  padding-bottom: 1.5rem;
  grid-area: 1 / 1;
  width: auto;
}
.registered h1 {
  font-size: clamp(2.25rem, 4.3vw, 3.85rem);
}
.registered .copy .session-note {
  font-size: clamp(0.96rem, 1.2vw, 1.08rem);
  margin: 0;
}
.registered .art {
  position: relative;
  grid-area: 2 / 1;
  align-self: end;
  width: 100%;
  max-height: 15rem;
  margin: 0;
}
.registered .panel {
  grid-area: 1 / 2 / 3 / 3;
}
.utilities {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.8rem 0 1.3rem;
}
.utilities button {
  background: #e6f2ec;
  font-size: 0.92rem;
  color: var(--brand);
}
.device-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem 1.5rem;
  border-block: 1px solid var(--line);
  padding-block: 1.3rem;
  margin: 1.5rem 0 1rem;
}
.device-info .device-state {
  flex: 1 1 24rem;
}
.device-info .status,
.device-info .utilities {
  margin: 0;
}
.device-info .storage-note {
  font-size: 0.87rem;
  margin-top: 0.25rem;
}
.utilities button:hover {
  background: #d9eae2;
}
@media (max-width: 767.98px) {
  .registered {
    grid-template-columns: minmax(0, 1fr);
  }
  .registered .copy {
    padding: 1.3rem clamp(1rem, 5vw, 2rem);
    position: relative;
  }
  .registered h1 {
    font-size: clamp(1.75rem, 7.5vw, 2.5rem);
    margin: 0;
  }
  .registered .session-note {
    display: none;
  }
  .registered .panel {
    grid-area: 2 / 1;
  }
  .registered .art {
    grid-area: 1 / 1;
    justify-self: end;
    right: -4%;
    width: min(43%, 11rem);
    max-height: 6.2rem;
  }
}
</style>
