<script setup lang="ts">
defineProps<{ title: string; icon: string }>()
const origin = window.location.origin
</script>

<template>
  <section class="preview row g-0 align-items-center" aria-labelledby="judul">
    <div class="copy col-md-7 col-lg-6">
      <p class="eyebrow">Tahap 01 <span aria-hidden="true">/</span> Fondasi</p>
      <h1 id="judul">{{ title }}</h1>
      <p class="address d-flex align-items-center gap-2 mb-0">
        <img :src="icon" alt="" width="20" height="20" />
        <span>{{ origin }}</span>
      </p>
    </div>
    <div class="art col-md-5 col-lg-6" aria-hidden="true">
      <svg viewBox="0 0 520 360" fill="none" focusable="false">
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stop-color="#188e7b" />
            <stop offset="1" stop-color="#a4d5b6" />
          </linearGradient>
          <path id="arch" d="M100 360V207Q100 112 260 38Q420 112 420 207V360Z" />
          <clipPath id="window"><use href="#arch" /></clipPath>
          <path id="star" d="M0 -6Q0 0 5 0Q0 0 0 6Q0 0 -5 0Q0 0 0 -6" fill="#ffe1a2" />
          <g id="tower">
            <path d="M-8 0V-117H8V0M-12 -124H12L8 -114H-8ZM-6 -126V-143L0 -154L6 -143V-126Z" />
            <path d="M0 -152V-168" stroke="currentColor" stroke-width="2" />
          </g>
        </defs>
        <use
          href="#arch"
          stroke="#dfc78a"
          stroke-opacity=".62"
          transform="translate(-21 -23) scale(1.08)"
        />
        <use href="#arch" fill="url(#sky)" />
        <g clip-path="url(#window)">
          <path d="M254 97A29 29 0 1 0 284 140A26 26 0 0 1 254 97Z" fill="#ffe1a2" />
          <use
            v-for="[x, y] in [
              [154, 175],
              [207, 115],
              [308, 152],
              [360, 134],
              [324, 100],
              [210, 164],
              [175, 140],
            ]"
            :key="x"
            href="#star"
            :x="x"
            :y="y"
          />
          <path d="M90 285Q165 221 231 261T430 237V360H90Z" fill="#45a38a" />
          <g fill="#197966" color="#197966">
            <use href="#tower" x="145" y="354" />
            <use href="#tower" x="373" y="354" />
          </g>
          <path
            d="M176 350V281Q176 242 223 223Q244 213 260 194Q276 213 297 223Q344 242 344 281V350Z"
            fill="#f9dda1"
          />
          <path
            d="M260 194Q316 237 302 295H344V281Q344 242 297 223Q276 213 260 194Z"
            fill="#ddb370"
          />
          <path d="M260 175V200" stroke="#f9dda1" stroke-width="3" />
          <circle cx="260" cy="185" r="4" fill="#f9dda1" />
          <path d="M166 276H354V290H166Z" fill="#fef1c9" />
          <path d="M173 290H347V360H173Z" fill="#f0c77e" />
          <path
            v-for="x in [200, 240, 280, 320]"
            :key="x"
            :transform="`translate(${x} 303)`"
            d="M-11 60V15Q-11 6 0 0Q11 6 11 15V60Z"
            fill="#126554"
          />
          <path d="M69 305Q178 300 272 340T466 310V370H69Z" fill="#0b554b" />
          <path d="M430 279Q323 298 226 345T53 318V370H430Z" fill="#073e39" />
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.preview {
  overflow: hidden;
  border-radius: 1.5rem;
  background: linear-gradient(117deg, #073e39, #096150);
  color: #fffdf3;
}

.copy {
  padding: clamp(2.25rem, 6vw, 5.5rem) 0 clamp(2.25rem, 6vw, 5.5rem) clamp(1.5rem, 5vw, 5rem);
}

.eyebrow {
  display: flex;
  gap: 0.8em;
  align-items: center;
  color: #f9d58f;
  font-size: 0.77rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.eyebrow::before {
  content: '';
  width: 2rem;
  height: 2px;
  background: currentColor;
}

h1 {
  font-size: clamp(2.1rem, 4.65vw, 4.35rem);
  letter-spacing: -0.055em;
  font-weight: 650;
  margin-bottom: 1.45rem;
}

.address {
  color: #c6e9dc;
  overflow-wrap: anywhere;
}

.address img {
  filter: brightness(0) invert(1);
}

.art {
  align-self: end;
  padding-top: 2rem;
}

.art svg {
  display: block;
  width: 100%;
}

@media (max-width: 767.98px) {
  .copy {
    padding: 2rem 1.5rem 0;
  }

  .art {
    max-width: 26rem;
    margin-inline: auto;
    padding-top: 1.5rem;
  }
}
</style>
