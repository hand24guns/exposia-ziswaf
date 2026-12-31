<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <a class="visually-hidden-focusable skip-link" href="#konten">Langsung ke konten</a>
  <header class="border-bottom bg-white">
    <div class="container d-flex align-items-center justify-content-between gap-2 py-4">
      <div class="brand d-flex align-items-center" aria-label="EXPOSIA ZISWAF">
        <svg aria-hidden="true" viewBox="0 0 40 40" width="38" height="38">
          <path
            v-for="n in 4"
            :key="n"
            :transform="`rotate(${n * 90} 20 20)`"
            fill="currentColor"
            d="M20 0 28 8 20 16 12 8Z"
          />
          <path fill="#bd8838" d="M20 16 24 20 20 24 16 20Z" />
        </svg>
        <span class="wordmark">exposia</span>
        <span class="product">ZISWAF</span>
      </div>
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

.brand {
  color: var(--brand);
}

.brand svg {
  width: clamp(1.6rem, 4vw, 2.35rem);
  margin-right: 0.45rem;
}

.wordmark {
  font-size: clamp(1.35rem, 4vw, 1.75rem);
  line-height: 1;
  font-weight: 750;
  letter-spacing: -0.06em;
}

.product {
  font-size: clamp(0.63rem, 2vw, 0.8rem);
  letter-spacing: 0.14em;
  font-weight: 700;
  border-left: 1px solid #b5cac3;
  margin: 0.25rem 0 0 0.8em;
  padding-left: 0.95em;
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
