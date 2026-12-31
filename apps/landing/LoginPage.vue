<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import eye from 'bootstrap-icons/icons/eye.svg'
import hidden from 'bootstrap-icons/icons/eye-slash.svg'
import ArchIllustration from './ArchIllustration.vue'

const registerUrl = import.meta.env.VITE_REGISTER_URL
const account = useTemplateRef('account')
const password = useTemplateRef('password')
const showPassword = ref(false)
const missingAccount = ref(false)
const missingPassword = ref(false)
const submitted = ref(false)

// Belum ada autentikasi. Periksa isian di halaman saja, tanpa menyimpan atau mengirim data.
function previewLogin() {
  missingAccount.value = !account.value?.value.trim()
  missingPassword.value = !password.value?.value
  submitted.value = !missingAccount.value && !missingPassword.value
  if (missingAccount.value) account.value?.focus()
  else if (missingPassword.value) password.value?.focus()
  else if (password.value) {
    password.value.value = ''
    showPassword.value = false
  }
}
</script>

<template>
  <div class="login-view">
    <div class="page-width login-panel">
      <div class="patterned login-art"><ArchIllustration /></div>
      <section aria-labelledby="login-title">
        <p class="kicker">Edisi Online</p>
        <h1 id="login-title">Masuk ke akun Anda</h1>
        <p id="preview-note">Ini pratinjau formulir. Gunakan data contoh saja.</p>
        <form
          aria-labelledby="login-title"
          aria-describedby="preview-note"
          autocomplete="off"
          novalidate
          @submit.prevent="previewLogin"
          @input="submitted = false"
        >
          <label for="user-id" class="form-label">ID pengguna</label>
          <input
            id="user-id"
            ref="account"
            class="form-control"
            type="text"
            placeholder="Masukkan ID pengguna"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            required
            :aria-invalid="missingAccount"
            :aria-describedby="missingAccount ? 'account-error' : undefined"
            @input="missingAccount = false"
          />
          <p v-if="missingAccount" id="account-error" class="invalid-feedback d-block">
            Isi ID pengguna.
          </p>
          <label for="password" class="form-label mt-4">Kata sandi</label>
          <div class="position-relative">
            <input
              id="password"
              ref="password"
              class="form-control pe-5"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Masukkan kata sandi"
              required
              autocomplete="off"
              :aria-invalid="missingPassword"
              :aria-describedby="missingPassword ? 'password-error' : undefined"
              @input="missingPassword = false"
            />
            <button
              type="button"
              class="reveal"
              :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
              @click="showPassword = !showPassword"
            >
              <img :src="showPassword ? hidden : eye" alt="" width="20" height="20" />
            </button>
          </div>
          <p v-if="missingPassword" id="password-error" class="invalid-feedback d-block">
            Isi kata sandi.
          </p>
          <button type="submit" class="action submit w-100 mt-4">Masuk</button>
          <div role="status">
            <p v-if="submitted" class="feedback">
              Login belum aktif. Formulir ini tidak mengirim data.
            </p>
          </div>
          <p class="text-center mt-4 mb-0">Belum punya akun? <a :href="registerUrl">Daftar</a></p>
        </form>
      </section>
    </div>
  </div>
</template>
