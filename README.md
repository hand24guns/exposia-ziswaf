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

Pada Tahap 1 setiap aplikasi hanya menampilkan kerangka di `/`. Halaman menampilkan nama target dan origin aktual untuk memeriksa hasil build. Pengujian lokal tidak memerlukan akun Cloudflare.

## Pemeriksaan

```sh
npm run check
npx playwright install chromium --only-shell
npm run test:browser
```

- `npm run check` menjalankan pemeriksaan format, lint, tipe, unit test, dan ketiga build secara berurutan. Gunakan `npm run format` untuk merapikan kode.
- `npm test` menjalankan pengujian domain dan validasi di Node tanpa browser.
- `npm run test:browser` menguji hasil build. Kosongkan port 4173 sampai 4175. Playwright menjalankan server pratinjau serta Chromium untuk desktop, tablet, dan HP emulasi. Instal Chromium cukup sekali untuk versi Playwright yang dipakai. Jika tersedia Chromium lokal yang kompatibel, tetapkan `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` ke lokasi executable sebagai pengganti langkah instalasi browser.

## Batas kode

- `apps/` memuat tiga entry point beserta rute masing-masing.
- `packages/shared-ui/` memuat kerangka Vue, Bootstrap, dan fungsi pemasangan router serta Pinia. Setiap pemanggilan membuat instans baru.
- `packages/domain/` menyimpan tipe serta daftar nilai yang disetujui. Modul ini independen dari browser dan penyimpanan.
- `packages/validation/` menggunakan Zod untuk memeriksa nilai yang masuk. Uji unit berada di sebelah skema.
- `tests/` berisi pemeriksaan lintas aplikasi pada hasil build.
