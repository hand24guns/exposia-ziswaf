import desktop from 'bootstrap-icons/icons/pc-display.svg'
import android from 'bootstrap-icons/icons/android2.svg'
import apple from 'bootstrap-icons/icons/apple.svg'

export const guides = [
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
      'Ketuk menu tiga titik di Chrome. Pilih Instal dan buat pintasan atau Tambahkan ke layar utama.',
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
