<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { LoginForm } from '../../packages/application/loginOffline'
import { signIn, useSession } from './session'
import OfflineDashboard from './OfflineDashboard.vue'
import { useProfile } from './settings'
import { justRegistered } from './storage'
import eye from 'bootstrap-icons/icons/eye.svg'
import hide from 'bootstrap-icons/icons/eye-slash.svg'
import arrow from 'bootstrap-icons/icons/arrow-right.svg'

const session = useSession()
const title = useTemplateRef('title')
const username = useTemplateRef('username')
const password = useTemplateRef('password')
const errors = ref<Partial<Record<keyof LoginForm, string[]>>>({})
const message = ref('')
const signedOut = ref(false)
const visible = ref(false)
const busy = ref(false)
let pending: AbortController | undefined
const { profile, changed, refresh } = useProfile((reason) => {
  message.value = reason
  void nextTick(() => title.value?.focus())
})

function clearFeedback() {
  justRegistered.value = false
  signedOut.value = false
  message.value = ''
}

function clear() {
  pending?.abort()
  pending = undefined
  session.clear()
  if (username.value) username.value.value = ''
  if (password.value) password.value.value = ''
  visible.value = busy.value = signedOut.value = false
  errors.value = {}
  message.value = ''
}

// Halaman yang disimpan browser untuk tombol Kembali tidak boleh memulihkan sesi.
onMounted(() => window.addEventListener('pagehide', clear))
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', clear)
  clear()
})

async function submit() {
  if (busy.value || session.current || !username.value || !password.value) return
  const attempt = new AbortController()
  pending = attempt
  busy.value = true
  signedOut.value = visible.value = false
  message.value = ''
  errors.value = {}
  try {
    const response = signIn(
      { username: username.value.value, password: password.value.value },
      attempt.signal,
    )
    password.value.value = ''
    const result = await response
    if (attempt.signal.aborted) return
    if (result.status === 'invalid') errors.value = result.errors
    else if (result.status === 'denied')
      message.value = 'Tidak bisa masuk. Periksa username dan kata sandi Anda.'
  } catch {
    if (attempt.signal.aborted) return
    message.value = 'Gagal memeriksa akun. Periksa izin dan ruang penyimpanan, lalu coba lagi.'
  } finally {
    if (pending === attempt) {
      pending = undefined
      busy.value = false
    }
  }
  await nextTick()
  if (session.current) return
  if (errors.value.username) username.value?.focus()
  else password.value?.focus()
}

async function logout() {
  if (busy.value) return
  busy.value = true
  try {
    await session.signOut()
    signedOut.value = true
  } catch {
    message.value =
      'Anda sudah keluar, tetapi riwayat keluar gagal disimpan. Periksa penyimpanan perangkat.'
  } finally {
    busy.value = false
    await nextTick()
    title.value?.focus()
  }
}
</script>

<template>
  <OfflineDashboard
    v-if="session.current && profile"
    :session="session.current"
    :profile="profile"
    @logout="logout"
    @changed="changed"
    @recheck="refresh"
  />
  <div v-else-if="session.current" class="account" role="status">Memeriksa hak akses…</div>
  <div v-else class="account">
    <form
      aria-labelledby="account-title"
      :aria-busy="busy"
      novalidate
      @submit.prevent="submit"
      @input="clearFeedback"
    >
      <h2 id="account-title" ref="title" tabindex="-1">Masuk ke akun lokal</h2>
      <p aria-live="polite" class="hint">
        <strong v-if="justRegistered">Pendaftaran berhasil.</strong>
        <strong v-else-if="signedOut">Anda sudah keluar.</strong>
        <strong v-else>Akun lokal sudah terdaftar.</strong>
        <span v-if="justRegistered"> Silakan masuk.</span>
      </p>
      <label for="login-username">Username</label>
      <input
        id="login-username"
        ref="username"
        class="form-control"
        type="text"
        required
        autocapitalize="none"
        autocomplete="username"
        :spellcheck="false"
        :disabled="busy"
        :aria-invalid="!!errors.username"
        :aria-describedby="errors.username ? 'username-error' : undefined"
        @input="delete errors.username"
      />
      <p v-if="errors.username" id="username-error" class="error">{{ errors.username[0] }}</p>
      <label for="login-password">Kata sandi</label>
      <div class="position-relative">
        <input
          id="login-password"
          ref="password"
          class="form-control pe-5"
          required
          :type="visible ? 'text' : 'password'"
          autocapitalize="none"
          autocomplete="current-password"
          :spellcheck="false"
          :disabled="busy"
          :aria-invalid="!!errors.password"
          :aria-describedby="
            errors.password ? 'password-error' : message ? 'account-error' : undefined
          "
          @input="delete errors.password"
        />
        <button
          type="button"
          class="reveal"
          :disabled="busy"
          :aria-label="visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
          @click="visible = !visible"
        >
          <img :src="visible ? hide : eye" width="20" height="20" alt="" />
        </button>
      </div>
      <p v-if="errors.password" id="password-error" class="error">{{ errors.password[0] }}</p>
      <p v-if="message" id="account-error" role="alert" class="error">{{ message }}</p>
      <button type="submit" class="action" :disabled="busy">
        {{ busy ? 'Memeriksa…' : 'Masuk' }}
        <span v-if="busy" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
        <img v-else :src="arrow" width="20" height="20" alt="" />
      </button>
    </form>
  </div>
</template>

<style scoped>
.account {
  background: white;
  color: #093f37;
  padding: clamp(1.6rem, 4vw, 3.8rem);
  overflow-wrap: anywhere;
  min-width: 0;
  align-content: center;
}
h2 {
  font-weight: 700;
  font-size: clamp(1.6rem, 2.6vw, 2.15rem);
  letter-spacing: -0.04em;
  outline: none;
  margin: 0;
}
p {
  margin: 0;
}
.hint {
  font-size: 0.96rem;
  line-height: 1.55;
  color: #506a64;
  margin-top: 0.6rem;
}
strong {
  color: var(--brand);
  font-weight: 620;
}
label {
  font-size: 0.94rem;
  font-weight: 620;
  margin: 1.1rem 0 0.35rem;
}
input {
  min-height: 48px;
  padding: 0.62rem 0.9rem;
  border-radius: 0.7rem;
  border-color: #b8cec5;
  background: white;
  color: #143c37;
}
input:focus {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px #00645321;
}
input[aria-invalid='true'] {
  border-color: #b63f25;
}
button {
  border: none;
  border-radius: 0.75rem;
  min-height: 48px;
}
button:focus-visible {
  outline: 3px solid #ba8027;
  outline-offset: 2px;
}
button:disabled {
  opacity: 0.75;
}
.action {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  font-weight: 650;
  margin-top: 1.45rem;
  width: 100%;
  background: var(--brand);
  color: white;
  justify-content: center;
}
.action:enabled:hover {
  background: #004c40;
}
.action img {
  filter: invert(1);
}
.reveal {
  position: absolute;
  top: 0;
  right: 0;
  width: 48px;
  background: transparent;
}
.reveal img {
  filter: brightness(0) saturate(100%) invert(31%) sepia(20%) saturate(1500%) hue-rotate(118deg);
}
.error {
  color: #a02d17;
  font-size: 0.9rem;
  margin-top: 0.42rem;
}
@media (max-width: 767.98px) {
  .account {
    padding: 1.35rem clamp(1rem, 5vw, 2rem) 1.5rem;
  }
  .hint {
    font-size: 0.9rem;
  }
}
</style>
