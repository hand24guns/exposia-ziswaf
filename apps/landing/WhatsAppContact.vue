<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import whatsapp from 'bootstrap-icons/icons/whatsapp.svg'
import close from 'bootstrap-icons/icons/x-lg.svg'
import arrow from 'bootstrap-icons/icons/arrow-right.svg'

// Vue 3.5 belum mendeklarasikan atribut HTML Popover.
declare module 'vue' {
  interface HTMLAttributes {
    popover?: 'auto' | 'manual' | 'hint'
  }
  interface ButtonHTMLAttributes {
    popovertarget?: string
    popovertargetaction?: 'toggle' | 'show' | 'hide'
  }
}

const phone = '0819 9810 9662'
const destination = 'https://wa.me/62' + phone.replaceAll(' ', '').slice(1)
const hasPopover = 'showPopover' in HTMLElement.prototype
const draft = ref('')
const chatUrl = computed(() => {
  const url = new URL(destination)
  if (draft.value.trim()) url.searchParams.set('text', draft.value.trim())
  return url.href.replaceAll('+', '%20')
})

const corner = useTemplateRef('corner')
const panel = useTemplateRef('panel')
const overlaps = ref(false)
let observer: IntersectionObserver | undefined

// Beri jalan saat tombol edisi atau panduan melintasi sudut layar.
function watchCorner() {
  observer?.disconnect()
  overlaps.value = false
  if (!corner.value || !('IntersectionObserver' in window)) return
  const { offsetLeft, offsetTop } = corner.value
  const covered = new Set<Element>()
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) covered.add(entry.target)
        else covered.delete(entry.target)
      }
      overlaps.value = covered.size > 0
    },
    { rootMargin: `${6 - offsetTop}px 0px 0px ${6 - offsetLeft}px` },
  )
  document.querySelectorAll('.choices a, .editions a, .guide a, .guide summary').forEach((el) => {
    observer?.observe(el)
  })
}

// Sebagian papan ketik HP hanya memperkecil area layar yang terlihat.
const viewport = window.visualViewport
function fitPanel() {
  if (!viewport || !panel.value) return
  const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
  panel.value.classList.toggle('compact', viewport.height < 470)
  panel.value.style.setProperty('--keyboard', inset + 'px')
  panel.value.style.setProperty('--available', viewport.height + 'px')
}

function onToggle() {
  if (panel.value?.matches(':popover-open')) {
    fitPanel()
    viewport?.addEventListener('resize', fitPanel)
    viewport?.addEventListener('scroll', fitPanel)
  } else {
    stopFitting()
  }
}

function stopFitting() {
  viewport?.removeEventListener('resize', fitPanel)
  viewport?.removeEventListener('scroll', fitPanel)
}

onMounted(() => {
  watchCorner()
  window.addEventListener('resize', watchCorner)
})
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('resize', watchCorner)
  stopFitting()
})
</script>

<template>
  <div ref="corner" class="wa-contact d-print-none" :class="{ overlaps }">
    <button
      v-if="hasPopover"
      type="button"
      class="wa-trigger"
      popovertarget="wa-panel"
      aria-haspopup="dialog"
      aria-label="Tanya tim EXPOSIA lewat WhatsApp"
    >
      <img :src="whatsapp" width="28" height="28" alt="" />
    </button>
    <a
      v-else
      class="wa-trigger"
      :href="destination"
      target="_blank"
      rel="noopener noreferrer nofollow"
      aria-label="Buka WhatsApp untuk menghubungi tim EXPOSIA"
    >
      <img :src="whatsapp" width="28" height="28" alt="" />
    </a>
    <div
      v-if="hasPopover"
      id="wa-panel"
      ref="panel"
      popover="auto"
      role="dialog"
      aria-labelledby="wa-title"
      @toggle="onToggle"
    >
      <div class="wa-heading patterned">
        <img :src="whatsapp" width="30" height="30" alt="" />
        <div>
          <strong id="wa-title">Tim EXPOSIA ZISWAF</strong>
          <span>{{ phone }}</span>
        </div>
        <button
          type="button"
          aria-label="Tutup panel WhatsApp"
          popovertarget="wa-panel"
          popovertargetaction="hide"
          autofocus
        >
          <img :src="close" width="18" height="18" alt="" />
        </button>
      </div>
      <div class="wa-body">
        <label for="wa-message">
          <strong class="d-block">Assalamu’alaikum!</strong>
          Ada yang bisa kami bantu?
        </label>
        <textarea
          id="wa-message"
          v-model="draft"
          class="form-control"
          rows="2"
          maxlength="400"
          autocomplete="off"
          placeholder="Tulis pesan Anda…"
          aria-describedby="wa-hint"
        ></textarea>
        <a class="action submit" :href="chatUrl" target="_blank" rel="noopener noreferrer nofollow">
          Lanjut ke WhatsApp <img :src="arrow" width="18" height="18" alt="" />
        </a>
        <small id="wa-hint">
          Pesan baru terkirim setelah Anda menekan <strong>Kirim</strong> di WhatsApp.
        </small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wa-contact {
  --gap: clamp(0.875rem, 2vw, 1.5rem);
  --right: calc(var(--gap) + env(safe-area-inset-right));
  --bottom: calc(var(--gap) + env(safe-area-inset-bottom));
  --size: clamp(3rem, 5vw, 3.5rem);
  position: fixed;
  bottom: var(--bottom);
  right: var(--right);
  z-index: 10;
}

.wa-trigger {
  display: grid;
  place-items: center;
  width: var(--size);
  height: var(--size);
  border: 2px solid var(--paper);
  border-radius: 50%;
  background: linear-gradient(145deg, #10ae63, #04764a);
  box-shadow: 0 4px 14px #063e3638;
}

.overlaps .wa-trigger:not(:focus-visible) {
  visibility: hidden;
}

.wa-contact img {
  filter: brightness(0) invert(1);
}

#wa-panel {
  --lift: max(var(--keyboard, 0px), calc(var(--size) + env(safe-area-inset-bottom) + 0.75rem));
  position: fixed;
  inset: auto var(--right) calc(var(--gap) + var(--lift)) auto;
  margin: 0;
  padding: 0;
  width: min(22rem, 100% - var(--right) - var(--gap) - env(safe-area-inset-left));
  max-height: calc(var(--available, 100vh) - var(--lift) + var(--keyboard, 0px) - 2 * var(--gap));
  overflow: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: 1.25rem;
  background: var(--paper);
  box-shadow:
    0 10px 44px #062e2740,
    0 0 0 1px #0b52441a;
  color: var(--ink);
}

.wa-heading {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.85rem 0.65rem 0.85rem 1rem;
  line-height: 1.4;
}

.wa-heading span {
  display: block;
  color: var(--gold);
  font-size: 0.9rem;
  letter-spacing: 0.04em;
}

.wa-heading button {
  margin-left: auto;
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
}

.wa-heading button:hover {
  background: #ffffff1f;
}

.wa-heading button:focus-visible {
  outline-color: var(--gold);
  outline-offset: -3px;
}

.wa-body {
  display: grid;
  gap: 0.85rem;
  padding: 1.25rem;
  line-height: 1.45;
}

.wa-body textarea {
  padding: 0.75rem;
  resize: vertical;
}

.wa-body .action {
  min-height: 3rem;
  padding-inline: 0.65rem;
}

.wa-body small {
  color: var(--body);
  text-align: center;
  font-size: 0.82rem;
  text-wrap: balance;
}

#wa-panel.compact {
  --lift: max(var(--keyboard), env(safe-area-inset-bottom));
}

.compact .wa-heading {
  padding-block: 0.35rem;
}

.compact .wa-body {
  padding: 0.75rem 1rem;
  gap: 0.5rem;
}

.compact textarea {
  height: 3.25rem;
}

@media (prefers-reduced-motion: no-preference) {
  .wa-trigger {
    animation: wa-appear 320ms ease-out;
    transition: transform 180ms;
  }

  .wa-trigger:hover {
    transform: translateY(-3px);
  }

  #wa-panel:popover-open {
    animation: wa-appear 160ms ease-out;
  }
}

@keyframes wa-appear {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
}
</style>
