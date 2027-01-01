<script setup lang="ts">
import { ref } from 'vue'
import { roleNames, type RoleName, type UUID } from '../../../packages/domain'
import type { LocalUser, SettingsChange } from '../../../packages/validation/offlineSettings'
import { passwordHint } from '../../../packages/validation/registration'
import arrow from 'bootstrap-icons/icons/arrow-left.svg'

const props = defineProps<{
  user: LocalUser | 'new'
  actorId: UUID
  busy: boolean
  errors: Record<string, string[]>
}>()
const emit = defineEmits<{ cancel: []; save: [change: SettingsChange] }>()
const existing = props.user === 'new' ? null : props.user
const self = existing?.id === props.actorId
const fullName = ref(existing?.full_name ?? '')
const username = ref(existing?.username ?? '')
const role = ref<RoleName>(existing?.role ?? 'Staf/Panitia Amil')
const isActive = ref(existing?.is_active ?? true)
const password = ref('')
const confirmation = ref('')

function submit() {
  if (existing) {
    emit('save', {
      kind: 'user',
      id: existing.id,
      revision: existing.revision ?? null,
      fullName: fullName.value,
      role: role.value,
      isActive: isActive.value,
    })
  } else {
    emit('save', {
      kind: 'create',
      fullName: fullName.value,
      username: username.value,
      role: role.value,
      password: password.value,
      confirmation: confirmation.value,
    })
  }
}
</script>

<template>
  <form class="user-form" novalidate aria-labelledby="user-title" @submit.prevent="submit">
    <h3 id="user-title" tabindex="-1">{{ existing ? 'Edit pengguna' : 'Tambah pengguna' }}</h3>
    <p v-if="self">
      Anda dapat mengubah nama sendiri. Peran dan status Anda dikunci agar akses Superadmin tetap
      tersedia.
    </p>
    <p v-else-if="existing">Perubahan peran atau status mengakhiri sesi pengguna tersebut.</p>
    <p v-else>Buat akun untuk petugas yang memakai perangkat ini.</p>
    <fieldset :disabled="busy" class="settings-fields">
      <div>
        <label for="user-fullName">Nama lengkap</label>
        <input
          id="user-fullName"
          v-model="fullName"
          class="form-control"
          required
          autocomplete="off"
          :aria-invalid="!!errors.fullName"
          :aria-describedby="errors.fullName ? 'user-name-error' : undefined"
        />
        <small v-if="errors.fullName" id="user-name-error" class="invalid">{{
          errors.fullName[0]
        }}</small>
      </div>
      <div>
        <label for="user-username">Username</label>
        <input
          id="user-username"
          v-model="username"
          class="form-control"
          required
          :readonly="!!existing"
          autocapitalize="none"
          autocomplete="off"
          :spellcheck="false"
          :aria-invalid="!!errors.username"
          :aria-describedby="errors.username ? 'user-username-error' : undefined"
        />
        <small v-if="errors.username" id="user-username-error" class="invalid">{{
          errors.username[0]
        }}</small>
      </div>
      <div>
        <label for="user-role">Peran</label>
        <select id="user-role" v-model="role" class="form-select" :disabled="self">
          <option v-for="name in roleNames" :key="name">{{ name }}</option>
        </select>
      </div>
      <div v-if="existing">
        <label class="toggle"
          ><input
            v-model="isActive"
            type="checkbox"
            class="form-check-input"
            :disabled="self"
          />Akun aktif</label
        >
        <small v-if="!isActive">Pengguna tidak bisa masuk. Riwayatnya tetap tersimpan.</small>
      </div>
      <p v-if="role === 'Superadmin' && !self" class="wide caution">
        Superadmin memiliki akses penuh, termasuk mengatur akun dan izin petugas lain.
      </p>
      <template v-if="!existing">
        <div class="wide password-fields">
          <div>
            <label for="user-password">Kata sandi</label>
            <input
              id="user-password"
              v-model="password"
              type="password"
              class="form-control"
              required
              autocomplete="new-password"
              :aria-invalid="!!errors.password"
              aria-describedby="password-rule"
            />
            <small id="password-rule" :class="{ invalid: errors.password }">{{
              passwordHint
            }}</small>
          </div>
          <div>
            <label for="user-confirmation">Konfirmasi kata sandi</label>
            <input
              id="user-confirmation"
              v-model="confirmation"
              type="password"
              class="form-control"
              required
              autocomplete="new-password"
              :aria-invalid="!!errors.confirmation"
              :aria-describedby="errors.confirmation ? 'user-confirm-error' : undefined"
            />
            <small v-if="errors.confirmation" id="user-confirm-error" class="invalid">{{
              errors.confirmation[0]
            }}</small>
          </div>
        </div>
      </template>
    </fieldset>
    <div class="form-actions">
      <button type="button" :disabled="busy" @click="emit('cancel')">
        <img :src="arrow" width="18" height="18" alt="" />Batal
      </button>
      <button class="primary" type="submit" :disabled="busy">
        {{ busy ? 'Menyimpan…' : 'Simpan pengguna' }}
      </button>
    </div>
  </form>
</template>
