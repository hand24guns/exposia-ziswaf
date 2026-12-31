<template>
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
</template>

<style scoped>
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
</style>
