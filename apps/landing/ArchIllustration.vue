<script setup lang="ts">
import illustration from './amanah.webp'
</script>

<template>
  <svg class="arch" viewBox="0 0 570 520" aria-hidden="true" focusable="false" fill="none">
    <defs>
      <clipPath id="arch-window">
        <path d="M47 520V253Q47 109 285 29Q523 109 523 253V520Z" />
      </clipPath>
      <path id="spark" d="M0 -15Q2 -1 12 0Q2 1 0 15Q-2 1 -12 0Q-2 -1 0 -15" fill="#ffd893" />
    </defs>
    <path d="M33 520V249Q33 96 285 14Q537 96 537 249V520" stroke="#edbf76" stroke-width="1.6" />
    <path
      d="M22 520V246Q22 88 285 3Q548 88 548 246V520"
      stroke="#edbf76"
      stroke-opacity=".4"
      stroke-dasharray="3 5"
    />
    <image
      :href="illustration"
      x="39"
      y="28"
      width="492"
      height="492"
      clip-path="url(#arch-window)"
    />
    <use href="#spark" x="85" y="76" />
    <use href="#spark" transform="translate(110 46) scale(.6)" />
    <use href="#spark" x="465" y="64" />
    <use href="#spark" transform="translate(497 85) scale(.55)" />
    <use href="#spark" transform="translate(21 171) scale(.65)" />
    <use href="#spark" transform="translate(547 168) scale(.75)" />
  </svg>
</template>

<style scoped>
.arch {
  display: block;
  align-self: end;
  width: 100%;
  max-width: 37rem;
  margin-inline: auto;
}
</style>
