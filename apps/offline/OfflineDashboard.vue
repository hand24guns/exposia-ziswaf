<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import type { OfflineSession } from '../../packages/application/loginOffline'
import { labels, type OfflineProfile } from './settings'
import { connected } from './pwa'
import SettingsDialog from './settings/SettingsDialog.vue'
import MosqueHorizon from './MosqueHorizon.vue'
import grid from 'bootstrap-icons/icons/grid-1x2.svg'
import gear from 'bootstrap-icons/icons/gear.svg'
import shield from 'bootstrap-icons/icons/shield-check.svg'
import building from 'bootstrap-icons/icons/building.svg'
import exit from 'bootstrap-icons/icons/box-arrow-right.svg'
import wifi from 'bootstrap-icons/icons/wifi.svg'
import wifiOff from 'bootstrap-icons/icons/wifi-off.svg'
import incoming from 'bootstrap-icons/icons/arrow-down-left.svg'
import outgoing from 'bootstrap-icons/icons/arrow-up-right.svg'

const props = defineProps<{ session: OfflineSession; profile: OfflineProfile }>()
const emit = defineEmits<{ logout: []; changed: []; recheck: [] }>()
const greeting = useTemplateRef('greeting')
const settingsOpen = ref(false)
const permissionsOpen = ref(false)

// Hanya pratinjau jenis pencatatan. Izin mencatat tidak memberi akses ke data laporan.
const directions = [
  {
    permission: 'receipt.create',
    title: 'Penerimaan',
    description: 'Dari muzakki dan pemberi lainnya',
    icon: incoming,
  },
  {
    permission: 'distribution.create',
    title: 'Penyaluran',
    description: 'Untuk mustahik dan kelompok penerima',
    icon: outgoing,
  },
] as const
const visibleDirections = computed(() =>
  directions.filter(({ permission }) => props.profile.operations.includes(permission)),
)

onMounted(() => {
  greeting.value?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
})
</script>

<template>
  <div class="dashboard">
    <div class="identity">
      <header>
        <h1><img :src="grid" width="17" height="17" alt="" />Dashboard Offline</h1>
        <h2 ref="greeting" tabindex="-1">Selamat datang, {{ profile.fullName }}</h2>
        <p class="organization">
          <img :src="building" alt="" width="19" height="19" />
          <span>{{ profile.organizationName }}</span>
        </p>
        <MosqueHorizon class="skyline" />
      </header>
      <div class="toolbar">
        <div class="account-info">
          <span class="active-session">Sesi aktif</span>
          <strong>{{ session.role }}</strong>
        </div>
        <div class="controls">
          <button
            v-if="profile.canManage"
            type="button"
            aria-haspopup="dialog"
            @click="settingsOpen = true"
          >
            <img :src="gear" width="20" height="20" alt="" />Pengaturan
          </button>
          <button
            v-else
            type="button"
            :aria-expanded="permissionsOpen"
            aria-controls="my-permissions"
            @click="permissionsOpen = !permissionsOpen"
          >
            <img :src="shield" width="20" height="20" alt="" />Izin saya
          </button>
          <button type="button" class="exit" @click="emit('logout')">
            <img :src="exit" width="20" height="20" alt="" />Keluar
          </button>
        </div>
      </div>
      <div
        v-if="!profile.canManage"
        v-show="permissionsOpen"
        id="my-permissions"
        aria-live="polite"
      >
        <ul v-if="profile.operations.length" aria-label="Izin saya">
          <li v-for="key in profile.operations" :key="key">{{ labels[key] }}</li>
        </ul>
        <p v-else>Belum ada izin operasional.</p>
        <p>Izin berlaku saat fitur terkait tersedia.</p>
      </div>
    </div>

    <section aria-labelledby="summary-title">
      <div class="summary-header">
        <h2 id="summary-title">Ringkasan ZISWAF</h2>
        <span class="network" aria-live="polite">
          <img :src="connected ? wifi : wifiOff" width="19" height="19" alt="" />
          {{ connected ? 'Jaringan tersedia' : 'Tanpa jaringan' }}
        </span>
      </div>
      <div v-if="visibleDirections.length" class="directions">
        <article v-for="item in visibleDirections" :key="item.permission">
          <span class="icon" :class="{ outgoing: item.permission === 'distribution.create' }">
            <img :src="item.icon" width="25" height="25" alt="" />
          </span>
          <div>
            <h3>{{ item.title }}</h3>
            <p>{{ item.description }}</p>
          </div>
        </article>
      </div>
      <p v-else>Peran Anda belum memiliki izin pencatatan. Hubungi Superadmin jika diperlukan.</p>
      <template v-if="visibleDirections.length">
        <div class="category-summary" aria-live="polite">
          <strong>Kategori aktif</strong>
          <span v-if="!profile.activeCategories"
            >Data kategori tidak bisa dibaca.
            {{ profile.canManage ? 'Periksa Pengaturan → Kategori.' : 'Hubungi Superadmin.' }}</span
          >
          <span v-else-if="!profile.activeCategories.length">Belum ada kategori aktif.</span>
          <template v-else>
            <span v-for="name in profile.activeCategories" :key="name" class="category">{{
              name
            }}</span>
          </template>
        </div>
        <p class="availability">Pencatatan belum tersedia dalam pratinjau ini.</p>
      </template>
    </section>
    <SettingsDialog
      v-if="settingsOpen && profile.canManage"
      :session="session"
      @close="settingsOpen = false"
      @changed="emit('changed')"
      @recheck="emit('recheck')"
    />
  </div>
</template>

<style scoped>
.dashboard {
  --inset: clamp(1.4rem, 3.4vw, 2.85rem);
  --green-icon: brightness(0) saturate(100%) invert(31%) sepia(20%) saturate(1500%)
    hue-rotate(118deg);
  overflow-wrap: anywhere;
}
h1,
h2,
h3,
p {
  margin: 0;
}
h1,
.organization,
.toolbar,
.account-info,
.controls,
button,
.summary-header,
.network,
article {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
img {
  flex: none;
}
.identity,
article {
  background: white;
  border: 1px solid var(--line);
  border-radius: 1.2rem;
}
.identity {
  border-radius: 1.45rem;
  box-shadow: 0 10px 25px #073d3508;
}
header {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 1.4rem 1.4rem 0 0;
  color: white;
  padding: clamp(2rem, 3vw, 2.7rem) 36% clamp(2rem, 3vw, 2.7rem) var(--inset);
  background:
    linear-gradient(105deg, #073e39 10%, #07584ce6),
    url('../landing/motif.svg') 0 0 / 76px;
}
h1 {
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--gold);
  font-size: 0.77rem;
  font-weight: 700;
}
h1 img,
.organization img,
button:not(.exit) img {
  filter: brightness(0) invert(1);
}
h2,
h3 {
  font-weight: 700;
  letter-spacing: -0.035em;
}
header h2 {
  font-size: clamp(1.65rem, 2.8vw, 2.4rem);
  margin-block: 1rem 0.75rem;
  outline: none;
  text-wrap: balance;
}
.organization {
  font-size: 1.05rem;
  color: #deefe9;
}
.skyline {
  position: absolute;
  bottom: -1px;
  right: 0;
  width: 36%;
  max-height: 96%;
  z-index: -1;
}
.controls {
  flex-wrap: wrap;
}
.toolbar,
.summary-header {
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
}
.toolbar {
  padding: 1rem var(--inset);
}
.account-info {
  flex-wrap: wrap;
  font-size: 0.92rem;
  gap: 0.6rem 1rem;
}
.active-session {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: #336959;
}
.active-session::before {
  content: '';
  width: 0.52rem;
  height: 0.52rem;
  border-radius: 50%;
  background: #128663;
  box-shadow: 0 0 0 4px #e2f4ec;
}
.account-info strong {
  font-weight: 650;
  border-left: 1px solid var(--line);
  padding-left: 1rem;
}
button {
  border: none;
  border-radius: 0.75rem;
  min-height: 46px;
  padding: 0.65rem 1.15rem;
  justify-content: center;
  background: var(--brand);
  color: white;
  font-weight: 650;
  font-size: 0.95rem;
}
button:hover {
  background: #004c40;
}
button:focus-visible {
  outline: 3px solid #ba8027;
  outline-offset: 3px;
}
.exit {
  background: #edf5f1;
  color: var(--brand);
}
.exit:hover {
  background: #dceee6;
}
.exit img,
.icon img,
.network img {
  filter: var(--green-icon);
}
#my-permissions {
  padding: 1rem var(--inset);
  border-top: 1px solid var(--line);
  font-size: 0.94rem;
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2rem;
  padding-left: 1.2rem;
  margin-bottom: 0.5rem;
}
li::marker {
  color: var(--brand);
}
#my-permissions p:last-child,
section p,
.network {
  color: #506a64;
  font-size: 0.92rem;
}
.summary-header {
  margin: 1.85rem 0 1rem;
}
.summary-header h2 {
  font-size: clamp(1.28rem, 2vw, 1.5rem);
}
.network {
  gap: 0.45rem;
}
.directions {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 1.15rem;
}
article {
  padding: clamp(1.2rem, 2.2vw, 1.8rem);
  gap: 1.1rem;
}
h3 {
  font-size: 1.16rem;
  margin-bottom: 0.3rem;
}
.icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 3.2rem;
  height: 3.2rem;
  background: #e2f4ec;
  border-radius: 1rem;
}
.icon.outgoing {
  background: #fff2d9;
}
.outgoing img {
  filter: brightness(0) saturate(100%) invert(39%) sepia(92%) saturate(670%) hue-rotate(359deg);
}
.category-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  color: #375f56;
  font-size: 0.89rem;
  gap: 0.45rem;
  margin-top: 1.2rem;
}
.category-summary strong {
  margin-right: 0.45rem;
  font-weight: 650;
}
.category {
  background: #e3f0e9;
  color: #135745;
  border-radius: 2rem;
  padding: 0.26rem 0.7rem;
}
.availability {
  margin-top: 0.8rem;
}
@media (max-width: 767.98px) {
  .dashboard {
    --inset: 1.15rem;
  }
  header {
    padding: 1.4rem var(--inset);
  }
  .skyline {
    width: min(59%, 16rem);
    opacity: 0.22;
    mask-image: linear-gradient(to right, transparent 10%, black 70%);
  }
  h1 {
    font-size: 0.7rem;
  }
  header h2 {
    margin-block: 0.85rem 0.55rem;
  }
  .organization {
    font-size: 0.96rem;
  }
  .toolbar,
  .controls {
    gap: 0.7rem;
  }
  .account-info,
  .controls {
    width: 100%;
  }
  .account-info {
    font-size: 0.87rem;
    gap: 0.8rem;
  }
  .account-info strong {
    padding-left: 0.8rem;
  }
  button {
    padding-inline: 0.7rem;
    font-size: 0.91rem;
    gap: 0.45rem;
  }
  button:first-child {
    flex: 1 1 auto;
  }
  .category-summary strong {
    width: 100%;
  }
  .summary-header {
    margin: 1.4rem 0 0.8rem;
    gap: 0.5rem;
  }
  .network {
    font-size: 0.8rem;
  }
  .directions {
    grid-auto-flow: row;
    gap: 0.75rem;
  }
  article {
    gap: 0.9rem;
    padding: 1rem;
  }
  .icon {
    width: 2.7rem;
    height: 2.7rem;
    border-radius: 0.85rem;
  }
}
</style>
