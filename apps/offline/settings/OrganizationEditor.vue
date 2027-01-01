<script setup lang="ts">
import { reactive, watch } from 'vue'
import type { Organization, SettingsChange } from '../../../packages/validation/offlineSettings'

const props = defineProps<{
  organization: Organization
  busy: boolean
  errors: Record<string, string[]>
}>()
const emit = defineEmits<{ save: [change: SettingsChange] }>()
const fields = [
  { key: 'organizationName', label: 'Nama masjid atau lembaga' },
  { key: 'phone', label: 'Telepon atau WhatsApp (opsional)' },
  { key: 'address', label: 'Alamat' },
] as const
const values = reactive({ organizationName: '', address: '', phone: '' })
watch(
  () => props.organization,
  (org) => {
    values.organizationName = org.name
    values.address = org.address
    values.phone = org.phone ?? ''
  },
  { immediate: true },
)
</script>

<template>
  <form
    novalidate
    aria-labelledby="organization-title"
    @submit.prevent="
      emit('save', { kind: 'organization', revision: organization.revision ?? null, ...values })
    "
  >
    <h3 id="organization-title" tabindex="-1">Identitas organisasi</h3>
    <p>Identitas ini akan tercantum pada laporan dan bukti cetak.</p>
    <fieldset :disabled="busy" class="settings-fields">
      <div v-for="{ key, label } in fields" :key="key" :class="{ wide: key === 'address' }">
        <label :for="'org-' + key">{{ label }}</label>
        <textarea
          v-if="key === 'address'"
          :id="'org-' + key"
          v-model="values.address"
          required
          rows="3"
          class="form-control"
          :aria-invalid="!!errors[key]"
          :aria-describedby="errors[key] ? 'err-' + key : undefined"
        ></textarea>
        <input
          v-else
          :id="'org-' + key"
          v-model="values[key]"
          :type="key === 'phone' ? 'tel' : 'text'"
          :required="key !== 'phone'"
          class="form-control"
          :aria-invalid="!!errors[key]"
          :aria-describedby="errors[key] ? 'err-' + key : undefined"
        />
        <small v-if="errors[key]" :id="'err-' + key" class="invalid">{{ errors[key][0] }}</small>
      </div>
    </fieldset>
    <div class="form-actions">
      <button type="submit" class="primary" :disabled="busy">
        {{ busy ? 'Menyimpan…' : 'Simpan identitas' }}
      </button>
    </div>
  </form>
</template>
