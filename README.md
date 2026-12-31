# EXPOSIA ZISWAF

Baca [dokumen arsitektur](docs/PRODUCT-ARCHITECTURE.md) sebelum mengubah kode. Dokumen tersebut memuat keputusan produk, batas tiap tahap, dan aturan pengembangan.

## Menjalankan proyek

Gunakan Node.js 24 dan npm 11. Dari direktori utama, jalankan `npm ci`. Versi Node yang diuji tercatat di `.nvmrc`. Semua aplikasi berbagi satu lockfile.

| Aplikasi | Pengembangan          | Alamat lokal           | Build mandiri           | Hasil                |
| -------- | --------------------- | ---------------------- | ----------------------- | -------------------- |
| Landing  | `npm run dev:landing` | http://localhost:4173/ | `npm run build:landing` | `apps/landing/dist/` |
| Offline  | `npm run dev:offline` | http://localhost:4174/ | `npm run build:offline` | `apps/offline/dist/` |
| Online   | `npm run dev:online`  | http://localhost:4175/ | `npm run build:online`  | `apps/online/dist/`  |

Jalankan tiap server dalam terminal terpisah. Port dibuat tetap agar origin tidak berpindah. Setelah build, gunakan `npm run preview:landing`, `npm run preview:offline`, atau `npm run preview:online` pada port yang sama setelah menghentikan server pengembangan terkait.

## Landing page dan navigasi

Buka [beranda lokal](http://localhost:4173/) saat ketiga server berjalan. **Gunakan Offline** membuka kerangka Offline. **Gunakan Online** membuka [form login](http://localhost:4173/login) pada origin yang sama. **Daftar** di dalam form membuka [pratinjau pendaftaran](http://localhost:4175/register).

Gunakan data contoh. Form hanya memeriksa isian kosong. Tombol **Masuk** tidak mengirim data, membuat sesi, atau membuka dashboard. Panduan pemasangan menjelaskan alur setelah PWA tersedia. Lihat batas implementasi pada Bagian 13 dokumen arsitektur.

| Lingkungan      | Perintah                                             | Tujuan dan direktori                                                                                 |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Lokal           | `npm run dev:landing` atau `npm run preview:landing` | Tujuan lokal di Bagian 3.1. Perintah pratinjau lokal membuat ulang `apps/landing/development/dist/`. |
| Pratinjau HTTPS | `npm run build:landing:preview`                      | Origin uji yang diberikan saat build. Hasil di `apps/landing/preview/dist/`.                         |
| Produksi        | `npm run build:landing`                              | Tujuan produksi di Bagian 3.1. Hasil di `apps/landing/dist/`.                                        |

Untuk pratinjau HTTPS, isi `PREVIEW_OFFLINE_ORIGIN` dan `PREVIEW_ONLINE_ORIGIN` di lingkungan build atau di `apps/landing/.env.preview.local`. Gunakan dua origin HTTPS pratinjau yang terpisah dari landing dan dari produksi, tanpa path atau kredensial. Alamat tujuan akan terlihat di browser. Build pratinjau berhenti jika kedua nilai tidak lengkap. Untuk uji lokal, kedua variabel ini tidak diperlukan.

Ketika pengujian hosting diizinkan, pastikan permintaan langsung dan muat ulang `/login` di landing serta `/register` di Online mengembalikan `index.html` milik aplikasi masing-masing. Perintah build tidak melakukan deployment.

## Pemeriksaan

```sh
npm run check
npx playwright install chromium --only-shell
npm run test:browser
```

- `npm run check` menjalankan pemeriksaan format, lint, tipe, unit test, dan ketiga build secara berurutan. Gunakan `npm run format` untuk merapikan kode.
- `npm test` menjalankan pengujian konfigurasi tujuan navigasi, domain, dan validasi di Node tanpa browser.
- `npm run test:browser` menguji hasil build. Kosongkan port 4173 sampai 4175. Playwright menjalankan server pratinjau serta Chromium untuk desktop, tablet, dan HP emulasi. Instal Chromium cukup sekali untuk versi Playwright yang dipakai. Jika tersedia Chromium lokal yang kompatibel, tetapkan `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` ke lokasi executable sebagai pengganti langkah instalasi browser.

## Batas kode

- `apps/` memuat tiga entry point beserta rute masing-masing.
- `packages/shared-ui/` memuat kerangka Vue, Bootstrap, dan fungsi pemasangan router serta Pinia. Setiap pemanggilan membuat instans baru.
- `packages/domain/` menyimpan tipe serta daftar nilai yang disetujui. Modul ini independen dari browser dan penyimpanan.
- `packages/validation/` menggunakan Zod untuk memeriksa nilai yang masuk. Uji unit berada di sebelah skema.
- `tests/` berisi pemeriksaan lintas aplikasi pada hasil build.
