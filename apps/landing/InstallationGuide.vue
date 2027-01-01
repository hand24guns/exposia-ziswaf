<script setup lang="ts">
import { guides } from '../../packages/shared-ui/installation'
import chevron from 'bootstrap-icons/icons/chevron-down.svg'

const offlineUrl = import.meta.env.VITE_OFFLINE_URL
</script>

<template>
  <section id="panduan" class="page-width guide" tabindex="-1" aria-labelledby="guide-title">
    <div>
      <p class="kicker">Panduan instalasi</p>
      <h2 id="guide-title">Pasang edisi Offline</h2>
      <p>
        Pasang aplikasi web (PWA) langsung dari browser. Saat terhubung ke internet,
        <a :href="offlineUrl">buka edisi Offline</a> dan tunggu sampai halaman selesai dimuat.
        Lanjutkan dari sana sesuai panduan perangkat Anda.
      </p>
      <p class="small">
        Setelah memasang, buka aplikasi dari ikon. Daftar sekali di perangkat ini, lalu masuk dengan
        akun lokal. Gunakan data contoh selama uji coba. Pencatatan belum tersedia.
      </p>
    </div>
    <div>
      <details v-for="guide in guides" :key="guide.name" name="perangkat">
        <summary>
          <img :src="guide.icon" alt="" width="22" height="22" />
          <span
            >{{ guide.name }} <small>{{ guide.browser }}</small></span
          >
          <img class="chevron" :src="chevron" alt="" width="18" height="18" />
        </summary>
        <ol>
          <li v-for="step in guide.steps" :key="step">{{ step }}</li>
          <li>
            Buka kembali aplikasi lewat ikonnya. Tunggu sampai muncul “Siap digunakan tanpa
            internet” sebelum memutus koneksi.
          </li>
        </ol>
      </details>
      <p class="small mt-4 mb-0">
        <strong>Cadangkan data secara berkala.</strong> Catatan lokal bisa hilang jika data situs
        dihapus atau perangkat rusak.
      </p>
    </div>
  </section>
</template>
