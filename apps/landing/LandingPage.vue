<script setup lang="ts">
import { RouterLink } from 'vue-router'
import laptop from 'bootstrap-icons/icons/laptop.svg'
import cloud from 'bootstrap-icons/icons/cloud.svg'
import journal from 'bootstrap-icons/icons/journal-check.svg'
import people from 'bootstrap-icons/icons/people.svg'
import report from 'bootstrap-icons/icons/clipboard-data.svg'
import history from 'bootstrap-icons/icons/clock-history.svg'
import down from 'bootstrap-icons/icons/arrow-down.svg'
import ArchIllustration from './ArchIllustration.vue'
import InstallationGuide from './InstallationGuide.vue'
import WhatsAppContact from './WhatsAppContact.vue'

const offlineUrl = import.meta.env.VITE_OFFLINE_URL
const features = [
  {
    icon: journal,
    title: 'Penerimaan',
    text: 'Catat pemberi dan jenis donasi. Untuk zakat fitrah, simpan juga jumlah tanggungan.',
  },
  {
    icon: people,
    title: 'Penyaluran',
    text: 'Lihat siapa saja yang menerima bantuan, baik perorangan maupun kelompok.',
  },
  {
    icon: report,
    title: 'Laporan',
    text: 'Pilih periode dan cetak rincian uang, beras, barang, dan makanan sesuai satuannya.',
  },
  {
    icon: history,
    title: 'Riwayat transaksi',
    text: 'Telusuri perubahan catatan dan alasan pembatalan setiap transaksi.',
  },
]
</script>

<template>
  <section class="hero patterned" aria-labelledby="headline">
    <div class="page-width hero-layout">
      <div class="hero-copy">
        <p class="kicker">Untuk masjid dan panitia amil</p>
        <h1 id="headline">Kelola ZISWAF <em>lebih tertata.</em></h1>
        <p class="intro">
          Catat penerimaan dan penyaluran zakat, infak, sedekah, wakaf, serta fidyah. Siapkan
          laporan untuk jemaah dalam satu aplikasi.
        </p>
        <div class="choices">
          <a class="action primary" :href="offlineUrl">
            <img :src="laptop" alt="" width="21" height="21" /> Gunakan Offline
          </a>
          <RouterLink class="action secondary" to="/login">
            <img :src="cloud" alt="" width="22" height="22" /> Gunakan Online
          </RouterLink>
        </div>
        <a class="compare" href="#edisi">
          Bandingkan edisi <img :src="down" width="15" height="15" alt="" />
        </a>
      </div>
      <ArchIllustration />
    </div>
  </section>

  <section id="fitur" class="page-width features" tabindex="-1" aria-labelledby="feature-title">
    <h2 id="feature-title" class="ornament">Fitur utama</h2>
    <div class="feature-list">
      <article v-for="feature in features" :key="feature.title">
        <span class="feature-icon"><img :src="feature.icon" alt="" width="25" height="25" /></span>
        <h3>{{ feature.title }}</h3>
        <p>{{ feature.text }}</p>
      </article>
    </div>
  </section>

  <section id="edisi" tabindex="-1" aria-labelledby="edition-title">
    <div class="page-width editions">
      <div>
        <p class="kicker">Pilihan edisi</p>
        <h2 id="edition-title">Bagaimana panitia Anda bekerja?</h2>
        <p>
          Kedua edisi menyimpan data secara terpisah. Pemindahan data dilakukan secara manual
          melalui file JSON, tanpa sinkronisasi otomatis.
        </p>
      </div>
      <article>
        <h3><img :src="laptop" width="26" height="26" alt="" /> Offline</h3>
        <strong>Satu perangkat di meja panitia</strong>
        <p>
          Setelah pemasangan awal, petugas bisa bekerja tanpa internet. Catatan tersimpan di
          perangkat itu saja.
        </p>
        <a href="#panduan">Cara memasang Offline <span aria-hidden="true">↓</span></a>
      </article>
      <article>
        <h3><img :src="cloud" width="28" height="28" alt="" /> Online</h3>
        <strong>Beberapa petugas dan perangkat</strong>
        <p>
          Dengan koneksi internet, panitia dapat mengakses catatan organisasi yang sama dari
          perangkat masing-masing.
        </p>
        <RouterLink to="/login">Masuk ke Online <span aria-hidden="true">→</span></RouterLink>
      </article>
    </div>
  </section>

  <InstallationGuide />
  <WhatsAppContact />
</template>
