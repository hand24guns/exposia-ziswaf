<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppBrand from './AppBrand.vue'
</script>

<template>
  <a class="visually-hidden-focusable skip-link" href="#konten">Langsung ke konten</a>
  <header class="border-bottom bg-white">
    <div class="container d-flex align-items-center justify-content-between gap-2 py-4">
      <AppBrand />
      <span class="preview-tag">Pratinjau</span>
    </div>
  </header>
  <main id="konten" class="container" tabindex="-1">
    <RouterView />
  </main>
</template>

<style>
:root {
  --bs-body-bg: #f6f8f5;
  --bs-body-color: #143c37;
  --bs-border-color: #dce6e2;
  --brand: #006453;
}

.skip-link:focus {
  position: absolute;
  inset: 0 auto auto 0;
  z-index: 1;
  padding: 0.8rem 1rem;
  background: white;
  color: var(--brand);
}

.preview-tag {
  background: #eaf5ef;
  color: #1f6958;
  font-weight: 600;
  font-size: clamp(0.72rem, 2vw, 0.85rem);
  padding: 0.4em 0.85em;
  border-radius: 2rem;
}

#konten {
  padding-block: clamp(1.5rem, 5vw, 4rem);
}
</style>
