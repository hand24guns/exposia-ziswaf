<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { z } from 'zod'
import {
  AccessDenied,
  OwnAccessChange,
  StaleSettings,
  UsernameTaken,
} from '../../../packages/application/offlineSettings'
import type { OfflineSession } from '../../../packages/application/loginOffline'
import {
  settingsChangeSchema,
  type LocalUser,
  type SettingsChange,
} from '../../../packages/validation/offlineSettings'
import { readSettings, saveSettings, type SettingsSnapshot } from '../settings'
import UserEditor from './UserEditor.vue'
import PermissionsEditor from './PermissionsEditor.vue'
import OrganizationEditor from './OrganizationEditor.vue'
import CategoryEditor from './CategoryEditor.vue'
import tags from 'bootstrap-icons/icons/tags.svg'
import people from 'bootstrap-icons/icons/people.svg'
import shield from 'bootstrap-icons/icons/shield-check.svg'
import building from 'bootstrap-icons/icons/buildings.svg'
import close from 'bootstrap-icons/icons/x-lg.svg'
import add from 'bootstrap-icons/icons/person-plus.svg'
import pencil from 'bootstrap-icons/icons/pencil.svg'
import check from 'bootstrap-icons/icons/check-circle-fill.svg'

const props = defineProps<{ session: OfflineSession }>()
const emit = defineEmits<{ close: []; changed: []; recheck: [] }>()
const dialog = useTemplateRef('dialog')
const body = useTemplateRef('body')
const data = shallowRef<SettingsSnapshot>()
const tabs = [
  { key: 'users', label: 'Pengguna', icon: people },
  { key: 'permissions', label: 'Master izin', icon: shield },
  { key: 'organization', label: 'Organisasi', icon: building },
  { key: 'categories', label: 'Kategori', icon: tags },
] as const
type Tab = (typeof tabs)[number]['key']
const tab = ref<Tab>('users')
const editing = shallowRef<LocalUser | 'new'>()
const busy = ref(false)
const error = ref('')
const notice = ref('')
const errors = ref<Record<string, string[]>>({})
const stale = ref(false)
const controller = new AbortController()
const { signal } = controller

function focusBody() {
  void nextTick(() => {
    const target =
      body.value?.querySelector<HTMLElement>(
        '[role="alert"], [aria-invalid="true"], [role="status"]',
      ) ?? body.value?.querySelector('h3')
    target?.focus()
    if (dialog.value && !Object.keys(errors.value).length) dialog.value.scrollTop = 0
  })
}

function select(key: Tab, user?: LocalUser | 'new') {
  tab.value = key
  editing.value = user
  errors.value = {}
  notice.value = error.value = ''
  focusBody()
}

async function load() {
  busy.value = true
  try {
    data.value = await readSettings(props.session)
    stale.value = false
    select(tab.value)
  } catch {
    data.value = undefined
    error.value = 'Pengaturan tidak bisa dibuka. Periksa data dan penyimpanan perangkat.'
    emit('recheck')
  } finally {
    busy.value = false
  }
}

const messages = {
  create: 'Pengguna ditambahkan. Akun sudah bisa digunakan di perangkat ini.',
  user: 'Perubahan pengguna disimpan.',
  permissions: 'Izin baru berlaku untuk semua pengguna dengan peran tersebut.',
  organization: 'Identitas organisasi disimpan.',
  categories: 'Status kategori disimpan.',
}

async function save(input: SettingsChange) {
  if (busy.value || stale.value) return
  notice.value = error.value = ''
  errors.value = {}
  const parsed = settingsChangeSchema.safeParse(input)
  if (!parsed.success) {
    errors.value = z.flattenError(parsed.error).fieldErrors
    if (!Object.keys(errors.value).length) error.value = 'Periksa kembali isian Anda.'
    return focusBody()
  }
  busy.value = true
  try {
    await saveSettings(props.session, parsed.data, signal)
    if (signal.aborted) return
    emit('changed')
    await load()
    if (data.value) notice.value = messages[input.kind]
  } catch (reason) {
    if (signal.aborted) return
    if (reason instanceof UsernameTaken)
      errors.value = { username: ['Username sudah digunakan. Pilih username lain.'] }
    else if (reason instanceof StaleSettings) {
      stale.value = true
      error.value = 'Data sudah berubah di tab lain. Muat data terbaru sebelum mengedit lagi.'
    } else if (reason instanceof OwnAccessChange)
      error.value = 'Anda tidak dapat mengubah peran atau status akun sendiri.'
    else if (reason instanceof AccessDenied) emit('recheck')
    else
      error.value = 'Perubahan gagal disimpan. Periksa ruang dan izin penyimpanan, lalu coba lagi.'
  } finally {
    busy.value = false
    focusBody()
  }
}

onMounted(() => {
  dialog.value?.showModal()
  void load()
})
onBeforeUnmount(() => {
  controller.abort()
  dialog.value?.close()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="settings-dialog"
    aria-labelledby="settings-title"
    @cancel="busy && $event.preventDefault()"
    @close="emit('close')"
  >
    <header class="settings-header">
      <div>
        <p>Edisi Offline</p>
        <h2 id="settings-title">Pengaturan</h2>
      </div>
      <button type="button" :disabled="busy" aria-label="Tutup pengaturan" @click="dialog?.close()">
        <img :src="close" width="20" height="20" alt="" />
      </button>
    </header>
    <nav aria-label="Bagian pengaturan">
      <button
        v-for="item in tabs"
        :key="item.key"
        type="button"
        :aria-pressed="tab === item.key"
        :disabled="busy || !data || stale"
        @click="select(item.key)"
      >
        <img :src="item.icon" width="20" height="20" alt="" />{{ item.label }}
      </button>
    </nav>
    <div ref="body" class="settings-content" :aria-busy="busy">
      <div v-if="error" tabindex="-1" role="alert" class="feedback failed">
        {{ error }}
        <button v-if="stale || !data" :disabled="busy" type="button" @click="load">
          Muat data terbaru
        </button>
      </div>
      <p v-if="notice" tabindex="-1" role="status" class="feedback">
        <img :src="check" width="18" height="18" alt="" />{{ notice }}
      </p>
      <template v-if="data && !stale">
        <UserEditor
          v-if="editing"
          :user="editing"
          :actor-id="session.userId"
          :busy="busy"
          :errors="errors"
          @cancel="select('users')"
          @save="save"
        />
        <template v-else-if="tab === 'users'">
          <div class="list-title">
            <div>
              <h3 tabindex="-1">Pengguna lokal</h3>
              <p>Akun hanya berlaku di instalasi ini.</p>
            </div>
            <button class="primary" type="button" :disabled="busy" @click="select('users', 'new')">
              <img :src="add" width="20" height="20" alt="" />Tambah pengguna
            </button>
          </div>
          <ul class="user-list" aria-label="Daftar pengguna">
            <li v-for="user in data.users" :key="user.id">
              <div class="person">
                <div class="initial" aria-hidden="true">
                  {{ Array.from(user.full_name)[0]?.toUpperCase() }}
                </div>
                <div>
                  <strong
                    >{{ user.full_name
                    }}<span v-if="user.id === session.userId"> (Anda)</span></strong
                  >
                  <small>@{{ user.username }}</small>
                </div>
              </div>
              <span class="user-role">{{ user.role }}</span>
              <span class="badge-state" :class="{ inactive: !user.is_active }">{{
                user.is_active ? 'Aktif' : 'Nonaktif'
              }}</span>
              <button
                type="button"
                :disabled="busy"
                class="edit-user"
                :aria-label="'Edit ' + user.username"
                @click="select('users', user)"
              >
                <img :src="pencil" width="16" height="16" alt="" /> Edit
              </button>
            </li>
          </ul>
        </template>
        <PermissionsEditor
          v-else-if="tab === 'permissions'"
          :permissions="data.permissions"
          :busy="busy"
          @save="save"
        />
        <template v-else-if="tab === 'categories'">
          <CategoryEditor
            v-if="data.categories"
            :key="data.categories.revision ?? 'initial'"
            :snapshot="data.categories"
            :busy="busy"
            @edit="notice = error = ''"
            @save="save"
          />
          <div v-else tabindex="-1" role="alert" class="feedback failed">
            Data kategori tidak lengkap atau rusak. Periksa penyimpanan dan versi aplikasi.
            <button type="button" :disabled="busy" @click="load">Muat data terbaru</button>
          </div>
        </template>
        <OrganizationEditor
          v-else
          :organization="data.organization"
          :errors="errors"
          :busy="busy"
          @save="save"
        />
      </template>
      <p v-else-if="busy" role="status">Membuka pengaturan…</p>
    </div>
  </dialog>
</template>

<style src="./settings.css"></style>
