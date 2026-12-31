<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import arrow from 'bootstrap-icons/icons/arrow-right.svg'
import back from 'bootstrap-icons/icons/arrow-left.svg'
import menu from 'bootstrap-icons/icons/list.svg'
import close from 'bootstrap-icons/icons/x-lg.svg'
import AppBrand from '../../packages/shared-ui/AppBrand.vue'

const route = useRoute()
const login = computed(() => route.path === '/login')
const expanded = ref(false)
const toggle = useTemplateRef('toggle')
const homeTitle = document.title

function closeMenu() {
  if (!expanded.value) return
  expanded.value = false
  toggle.value?.focus()
}

watch(
  () => route.path,
  (path, previous) => {
    document.title = login.value ? 'Masuk · EXPOSIA ZISWAF' : homeTitle
    expanded.value = false
    if (previous && previous !== path) {
      document.getElementById('konten')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <a class="visually-hidden-focusable skip-link" href="#konten">Langsung ke konten</a>
  <header id="beranda" class="site-header" @keydown.esc="closeMenu">
    <div class="page-width header-row">
      <RouterLink class="identity" to="/" aria-label="Beranda EXPOSIA ZISWAF">
        <AppBrand />
      </RouterLink>
      <template v-if="!login">
        <button
          ref="toggle"
          type="button"
          class="menu-toggle"
          aria-controls="navigasi"
          :aria-expanded="expanded"
          :aria-label="expanded ? 'Tutup menu' : 'Buka menu'"
          @click="expanded = !expanded"
        >
          <img :src="expanded ? close : menu" width="25" height="25" alt="" />
        </button>
        <nav
          id="navigasi"
          :class="{ expanded }"
          aria-label="Navigasi utama"
          @click="expanded = false"
        >
          <a href="#fitur">Fitur</a>
          <a href="#edisi">Pilihan edisi</a>
          <a href="#panduan">Panduan instalasi</a>
        </nav>
        <RouterLink class="action header-link" to="/login">
          Masuk <img :src="arrow" width="18" height="18" alt="" />
        </RouterLink>
      </template>
      <RouterLink v-else class="action back-link" to="/">
        <img :src="back" width="18" height="18" alt="" /> Beranda
      </RouterLink>
    </div>
  </header>
  <main id="konten" tabindex="-1"><RouterView /></main>
  <footer v-if="!login">
    <div class="page-width d-flex align-items-center justify-content-between flex-wrap gap-3">
      <AppBrand />
      <a href="#beranda">Kembali ke atas <span aria-hidden="true">↑</span></a>
    </div>
  </footer>
</template>
