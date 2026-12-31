<script setup lang="ts">
import desktop from 'bootstrap-icons/icons/pc-display.svg'
import android from 'bootstrap-icons/icons/android2.svg'
import apple from 'bootstrap-icons/icons/apple.svg'
import chevron from 'bootstrap-icons/icons/chevron-down.svg'

const offlineUrl = import.meta.env.VITE_OFFLINE_URL
const guides = [
  {
    name: 'Komputer',
    browser: 'Chrome',
    icon: desktop,
    steps: [
      'Buka menu tiga titik. Di bagian Transmisikan, simpan, dan bagikan, pilih Instal halaman sebagai aplikasi.',
      'Konfirmasi pemasangan. Jika ada ikon Instal di bilah alamat, Anda juga bisa memulai dari sana.',
    ],
  },
  {
    name: 'Android',
    browser: 'Chrome',
    icon: android,
    steps: [
      'Ketuk menu tiga titik di sebelah bilah alamat, lalu pilih Instal dan buat pintasan.',
      'Pilih Instal dan ikuti petunjuk hingga ikon aplikasi muncul di layar utama.',
    ],
  },
  {
    name: 'iPhone dan iPad',
    browser: 'Safari',
    icon: apple,
    steps: [
      'Ketuk Bagikan, lalu pilih Tambah ke Layar Utama. Di iPad, ketuk Lihat Lainnya jika diperlukan.',
      'Aktifkan Buka sebagai App Web jika tersedia, lalu ketuk Tambah.',
    ],
  },
]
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
        Panduan ini berlaku setelah edisi Offline dirilis. Versi pratinjau belum mendukung
        penggunaan tanpa internet.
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
            Buka kembali aplikasi lewat ikonnya. Tunggu hingga persiapan awal selesai sebelum
            memutus koneksi.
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
