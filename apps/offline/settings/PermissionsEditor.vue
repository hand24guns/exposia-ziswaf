<script setup lang="ts">
import { ref, watch } from 'vue'
import { editableRoles, operationalPermissions } from '../../../packages/domain/offlinePermissions'
import type { SettingsChange } from '../../../packages/validation/offlineSettings'
import { labels, type SettingsSnapshot } from '../settings'
import lock from 'bootstrap-icons/icons/lock-fill.svg'
import check from 'bootstrap-icons/icons/check-lg.svg'

const props = defineProps<{ permissions: SettingsSnapshot['permissions']; busy: boolean }>()
const emit = defineEmits<{ save: [change: SettingsChange] }>()
const matrix = ref(structuredClone(props.permissions.matrix))
watch(
  () => props.permissions,
  (value) => {
    matrix.value = structuredClone(value.matrix)
  },
)
</script>

<template>
  <form
    aria-labelledby="permissions-title"
    @submit.prevent="emit('save', { kind: 'permissions', matrix, revision: permissions.revision })"
  >
    <h3 id="permissions-title" tabindex="-1">Izin per peran</h3>
    <p>Centang tindakan yang diizinkan untuk semua akun dengan peran tersebut.</p>
    <table class="permissions">
      <caption class="visually-hidden">
        Izin operasional Offline
      </caption>
      <thead>
        <tr>
          <th scope="col">Tindakan</th>
          <th scope="col">Admin</th>
          <th scope="col">Staf/<wbr />Panitia Amil</th>
          <th scope="col" class="fixed-rights">Superadmin</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="permission in operationalPermissions" :key="permission">
          <th scope="row">{{ labels[permission] }}</th>
          <td v-for="role in editableRoles" :key="role">
            <label
              ><input
                v-model="matrix[role][permission]"
                :aria-label="role + ' · ' + labels[permission]"
                type="checkbox"
                class="form-check-input"
                :disabled="busy"
            /></label>
          </td>
          <td class="fixed-rights"><img :src="check" width="20" height="20" alt="Diizinkan" /></td>
        </tr>
      </tbody>
    </table>
    <div class="permission-note">
      <img :src="lock" width="18" height="18" alt="" />
      <p>
        Superadmin selalu memiliki semua izin. Hanya Superadmin yang dapat mengelola pengguna,
        organisasi, kategori dan izin, memulihkan cadangan serta menggabungkan data.
      </p>
    </div>
    <div class="form-actions">
      <small>Izin berlaku saat fitur terkait tersedia.</small>
      <button type="submit" class="primary" :disabled="busy">
        {{ busy ? 'Menyimpan…' : 'Simpan izin' }}
      </button>
    </div>
  </form>
</template>
