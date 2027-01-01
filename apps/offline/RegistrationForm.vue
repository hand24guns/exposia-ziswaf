<script setup lang="ts">
import { nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { passwordHint, type RegistrationForm } from '../../packages/validation/registration'
import { register } from './storage'
import MosqueHorizon from './MosqueHorizon.vue'
import eye from 'bootstrap-icons/icons/eye.svg'
import hide from 'bootstrap-icons/icons/eye-slash.svg'
import shield from 'bootstrap-icons/icons/shield-lock.svg'
import building from 'bootstrap-icons/icons/buildings.svg'
import person from 'bootstrap-icons/icons/person-badge.svg'
import arrow from 'bootstrap-icons/icons/arrow-right.svg'

const emit = defineEmits<{ cancel: [] }>()
type Field = keyof RegistrationForm
const form = reactive<RegistrationForm>({
  organizationName: '',
  address: '',
  phone: '',
  fullName: '',
  username: '',
  password: '',
  confirmation: '',
})
const errors = ref<Partial<Record<Field, string[]>>>({})
const visible = reactive({ password: false, confirmation: false })
const saving = ref(false)
const failed = ref(false)
const element = useTemplateRef('element')
const heading = useTemplateRef('heading')
const groups = [
  {
    title: 'Identitas organisasi',
    note: 'Nama, alamat, dan nomor yang diisi akan tercantum di laporan dan bukti cetak.',
    icon: building,
    fields: [
      { key: 'organizationName', label: 'Nama masjid atau lembaga', autocomplete: 'organization' },
      { key: 'address', label: 'Alamat', autocomplete: 'street-address' },
      { key: 'phone', label: 'Telepon atau WhatsApp', autocomplete: 'tel' },
    ],
  },
  {
    title: 'Akun Superadmin',
    note: '',
    icon: person,
    fields: [
      { key: 'fullName', label: 'Nama lengkap', autocomplete: 'name' },
      { key: 'username', label: 'Username', autocomplete: 'username' },
      { key: 'password', label: 'Kata sandi', autocomplete: 'new-password' },
      { key: 'confirmation', label: 'Konfirmasi kata sandi', autocomplete: 'new-password' },
    ],
  },
] as const

onMounted(() => {
  heading.value?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
})

function secret(key: Field): key is 'password' | 'confirmation' {
  return key === 'password' || key === 'confirmation'
}

function clearError(key: Field) {
  delete errors.value[key]
  if (key === 'password') delete errors.value.confirmation
}

async function submit() {
  if (saving.value) return
  saving.value = true
  failed.value = false
  try {
    const result = await register({ ...form })
    if (result.status === 'invalid') {
      errors.value = result.errors
    } else {
      form.password = form.confirmation = ''
      return
    }
  } catch {
    failed.value = true
  } finally {
    saving.value = false
  }
  await nextTick()
  element.value?.querySelector<HTMLElement>('[role="alert"], [aria-invalid="true"]')?.focus()
}
</script>

<template>
  <div class="registration">
    <div class="intro">
      <div>
        <h1 ref="heading" tabindex="-1">Registrasi <em>Offline</em></h1>
        <p>
          Daftarkan satu organisasi dan akun pertamanya. Pendaftaran hanya bisa dilakukan sekali di
          instalasi ini.
        </p>
      </div>
      <MosqueHorizon class="horizon" />
    </div>
    <form ref="element" novalidate :aria-busy="saving" @submit.prevent="submit">
      <div class="sections">
        <fieldset v-for="group in groups" :key="group.title" :disabled="saving">
          <legend><img :src="group.icon" alt="" width="22" height="22" />{{ group.title }}</legend>
          <div v-for="{ key, label, autocomplete } in group.fields" :key="key" class="field">
            <label :for="key">{{ label }}<span v-if="key === 'phone'"> (opsional)</span></label>
            <textarea
              v-if="key === 'address'"
              :id="key"
              v-model="form.address"
              class="form-control"
              rows="3"
              required
              :autocomplete="autocomplete"
              :aria-invalid="!!errors[key]"
              :aria-describedby="errors[key] ? key + '-error' : undefined"
              @input="clearError(key)"
            ></textarea>
            <div v-else class="position-relative">
              <input
                :id="key"
                v-model="form[key]"
                class="form-control"
                :class="{ secret: secret(key) }"
                :type="secret(key) && !visible[key] ? 'password' : key === 'phone' ? 'tel' : 'text'"
                :autocomplete="autocomplete"
                :required="key !== 'phone'"
                :autocapitalize="key === 'username' || secret(key) ? 'none' : 'words'"
                :spellcheck="false"
                :aria-invalid="!!errors[key]"
                :aria-describedby="
                  errors[key] ? key + '-error' : key === 'password' ? 'password-hint' : undefined
                "
                @input="clearError(key)"
              />
              <button
                v-if="secret(key)"
                type="button"
                class="reveal"
                :aria-label="(visible[key] ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()"
                @click="visible[key] = !visible[key]"
              >
                <img :src="visible[key] ? hide : eye" width="20" height="20" alt="" />
              </button>
            </div>
            <p v-if="errors[key]" :id="key + '-error'" class="error">{{ errors[key]?.[0] }}</p>
            <p v-else-if="key === 'password'" id="password-hint" class="hint">
              {{ passwordHint }} Simbol seperti # atau ! boleh digunakan. Lebih panjang lebih baik.
            </p>
          </div>
          <p v-if="group.note" class="hint print-note">{{ group.note }}</p>
        </fieldset>
      </div>
      <p v-if="failed" role="alert" tabindex="-1" class="error failure">
        Pendaftaran gagal disimpan. Periksa izin dan ruang penyimpanan perangkat, lalu coba lagi.
        Jangan hapus data situs.
      </p>
      <div class="bottom">
        <p>
          <img :src="shield" alt="" width="22" height="22" />
          <span
            >Data hanya tersimpan di perangkat ini. Gunakan data contoh saat uji coba. Setelah
            mendaftar, masuk dengan akun ini.</span
          >
        </p>
        <div class="buttons">
          <button type="button" class="back" :disabled="saving" @click="emit('cancel')">
            Kembali
          </button>
          <button type="submit" class="save" :disabled="saving">
            {{ saving ? 'Menyimpan…' : 'Daftar sekarang' }}
            <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
            <img v-else :src="arrow" alt="" width="19" height="19" />
          </button>
        </div>
      </div>
    </form>
  </div>
</template>

<style scoped>
.registration {
  margin: 0 auto;
  max-width: 66rem;
  background: #fff;
  color: #093f37;
  border-radius: 1.4rem;
  overflow: hidden;
  box-shadow:
    0 0 0 1px #d9e7df,
    0 12px 32px #073d3509;
  --space: clamp(1.2rem, 3vw, 2.35rem);
}
.intro {
  background: linear-gradient(110deg, #073e39, #086152);
  color: white;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 1.65rem var(--space);
}
.intro::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url('../landing/motif.svg') 0 0 / 72px;
  mask-image: linear-gradient(to right, transparent 20%, black);
  opacity: 0.12;
  z-index: -1;
}
.horizon {
  position: absolute;
  bottom: -1px;
  right: 1%;
  height: 92%;
  z-index: -1;
}
.intro div {
  max-width: min(70%, 36rem);
}
h1 {
  font-size: clamp(2rem, 4vw, 2.65rem);
  letter-spacing: -0.04em;
  font-weight: 700;
  outline: none;
  margin: 0 0 0.45rem;
}
em {
  font-family: Georgia, serif;
  color: #ffda97;
  font-weight: 500;
}
p {
  margin: 0;
}
.intro p {
  color: #e0f1e9;
}
.sections {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding-block: 1.8rem;
}
fieldset {
  padding: 0 var(--space);
  min-width: 0;
}
fieldset + fieldset {
  border-left: 1px solid #dce6e2;
}
legend {
  float: left;
  font-size: 1.22rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.7rem;
}
legend + .field {
  clear: both;
  padding-top: 0.9rem;
  margin-top: 0;
}
legend img,
.bottom p img,
.reveal img {
  filter: brightness(0) saturate(100%) invert(31%) sepia(20%) saturate(1500%) hue-rotate(118deg);
}
.field {
  margin-top: 0.9rem;
}
label {
  font-weight: 620;
  font-size: 0.925rem;
  margin-bottom: 0.35rem;
}
label span,
.hint,
.bottom p {
  color: #506a64;
  font-weight: 400;
}
.form-control {
  border-radius: 0.65rem;
  border-color: #b8cec5;
  background: white;
  padding: 0.58rem 0.85rem;
  min-height: 46px;
  color: #143c37;
  scroll-margin-top: 4rem;
}
textarea {
  min-height: 6rem;
  resize: vertical;
}
.form-control:focus {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px #00645321;
}
.secret {
  padding-right: 3.1rem;
}
button {
  color: var(--brand);
  background: none;
  border: 0;
  border-radius: 0.7rem;
  min-height: 46px;
  padding: 0.72rem 1.2rem;
  font-weight: 650;
}
button:focus-visible {
  outline: 3px solid #ba8027;
  outline-offset: 2px;
}
button:disabled {
  opacity: 0.75;
}
.reveal {
  position: absolute;
  right: 0;
  top: 0;
  padding: 0;
  width: 46px;
  height: 100%;
}
.hint,
.error {
  font-size: 0.86rem;
  margin-top: 0.35rem;
}
.hint.print-note {
  margin-top: 0.8rem;
}
.error {
  color: #a02d17;
  font-weight: 540;
}
[aria-invalid='true'] {
  border-color: #b63f25;
}
.failure {
  background: #fff1e9;
  padding: 1rem var(--space);
  margin: 0;
}
.bottom,
.bottom p,
.buttons,
.save {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}
.bottom {
  padding: 1.3rem var(--space);
  background: #f7faf7;
  border-top: 1px solid #dce6e2;
  justify-content: space-between;
}
.bottom p {
  font-size: 0.9rem;
  max-width: 30rem;
}
.bottom p img {
  flex-shrink: 0;
}
.buttons {
  flex-shrink: 0;
}
.save {
  color: white;
  background: var(--brand);
  justify-content: center;
}
.save:enabled:hover {
  background: #004c40;
}
.save img {
  filter: invert(1);
}
.back:enabled:hover {
  background: #e5f3ed;
}
@media (max-width: 991.98px) {
  .horizon {
    width: 34%;
    height: auto;
  }
  .bottom {
    flex-direction: column;
    align-items: stretch;
    gap: 1.1rem;
  }
  .bottom p {
    max-width: none;
  }
  .buttons {
    justify-content: flex-end;
  }
}
@media (max-width: 767.98px) {
  .intro div {
    max-width: none;
  }
  .intro {
    padding-block: 1.35rem;
  }
  .intro p {
    font-size: 0.93rem;
  }
  .horizon {
    display: none;
  }
  .sections {
    grid-template-columns: 1fr;
    padding: 0 var(--space);
  }
  fieldset {
    padding: 1.35rem 0;
  }
  fieldset + fieldset {
    border: 0;
    border-top: 1px solid #dce6e2;
  }
  .buttons {
    flex-direction: column-reverse;
    align-items: stretch;
    gap: 0.3rem;
  }
  .bottom {
    padding-bottom: 0.85rem;
  }
  .bottom p {
    align-items: flex-start;
  }
}
</style>
