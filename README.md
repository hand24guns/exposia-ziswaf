# EXPOSIA ZISWAF

Baca [dokumen arsitektur](docs/PRODUCT-ARCHITECTURE.md) sebelum mengubah kode. Dokumen tersebut memuat keputusan produk, batas tiap tahap, dan aturan pengembangan.

Repositori ini terbuka untuk kolaborasi melalui issue dan pull request. Gunakan data contoh. Jangan sertakan token, kata sandi atau data pengguna asli dalam kode, tangkapan layar maupun laporan masalah.

## Menjalankan proyek

Gunakan Node.js 24 dan npm 11. Dari direktori utama, jalankan `npm ci`. Versi Node yang diuji tercatat di `.nvmrc`. Semua aplikasi berbagi satu lockfile.

| Aplikasi | Pengembangan          | Alamat lokal           | Build mandiri           | Hasil                |
| -------- | --------------------- | ---------------------- | ----------------------- | -------------------- |
| Landing  | `npm run dev:landing` | http://localhost:4173/ | `npm run build:landing` | `apps/landing/dist/` |
| Offline  | `npm run dev:offline` | http://localhost:4174/ | `npm run build:offline` | `apps/offline/dist/` |
| Online   | `npm run dev:online`  | http://localhost:4175/ | `npm run build:online`  | `apps/online/dist/`  |

Jalankan tiap server dalam terminal terpisah. Port dibuat tetap agar origin tidak berpindah. Setelah build, gunakan `npm run preview:landing`, `npm run preview:offline`, atau `npm run preview:online` pada port yang sama setelah menghentikan server pengembangan terkait.

## Landing page dan navigasi

Buka [beranda lokal](http://localhost:4173/) saat ketiga server berjalan. **Gunakan Offline** membuka halaman pemasangan Offline. **Gunakan Online** membuka [form login](http://localhost:4173/login) pada origin yang sama. **Daftar** di dalam form membuka [pratinjau pendaftaran](http://localhost:4175/register).

Gunakan data contoh. Form hanya memeriksa isian kosong. Tombol **Masuk** tidak mengirim data, membuat sesi, atau membuka dashboard. Lihat batas implementasi pada Bagian 13 dokumen arsitektur.

| Lingkungan      | Perintah                                             | Tujuan dan direktori                                                                                 |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Lokal           | `npm run dev:landing` atau `npm run preview:landing` | Tujuan lokal di Bagian 3.1. Perintah pratinjau lokal membuat ulang `apps/landing/development/dist/`. |
| Pratinjau HTTPS | `npm run build:landing:preview`                      | Origin uji yang diberikan saat build. Hasil di `apps/landing/preview/dist/`.                         |
| Produksi        | `npm run build:landing`                              | Tujuan produksi di Bagian 3.1. Hasil di `apps/landing/dist/`.                                        |

Untuk pratinjau HTTPS, isi `PREVIEW_OFFLINE_ORIGIN` dan `PREVIEW_ONLINE_ORIGIN` di lingkungan build atau di `apps/landing/.env.preview.local`. Gunakan dua origin HTTPS pratinjau yang terpisah dari landing dan dari produksi, tanpa path atau kredensial. Alamat tujuan akan terlihat di browser. Build pratinjau berhenti jika kedua nilai tidak lengkap. Untuk uji lokal, kedua variabel ini tidak diperlukan.

Ketika pengujian hosting diizinkan, pastikan permintaan langsung dan muat ulang `/login` di landing serta `/register` di Online mengembalikan `index.html` milik aplikasi masing-masing. Perintah build tidak melakukan deployment.

## Menguji PWA Offline

Gunakan `npm run build:offline` lalu `npm run preview:offline`. Buka [edisi Offline lokal](http://localhost:4174/) atau [pratinjau HTTPS di HP](https://amilin-off.exposia.web.id/). Gunakan profil browser biasa. Server pengembangan tidak memasang Service Worker. Jalankan pengembangan dan pratinjau di profil terpisah agar cache pratinjau tidak menutupi perubahan lokal.

1. Saat terhubung ke internet, pilih **Pasang aplikasi**. Jika browser belum menawarkan pemasangan, buka **Cara memasang** dan ikuti petunjuk perangkat.
2. Buka ZISWAF melalui ikon. Tunggu **Siap digunakan tanpa internet**, lalu tutup aplikasi.
3. Aktifkan mode pesawat dan matikan Wi-Fi. Buka lagi dari ikon, pastikan halaman tampil, lalu pilih **Muat ulang**.
4. Jika persiapan gagal, hubungkan perangkat ke internet, periksa ruang penyimpanan, lalu pilih **Coba lagi**.

Hanya `apps/offline` yang menghasilkan manifest dan Service Worker. Vite menyusun daftar aset lokal saat build. Workbox menyimpan aset per revisi dalam cache `amilin-offline-shell` dan memperbaruinya saat versi baru terpasang. Sejak Tahap 3.3 status siap memerlukan cache lengkap dan database lokal yang valid. Pratinjau HTTPS sudah mencakup Tahap 4.1. Untuk memperbarui instalasi lama, buka aplikasi saat terhubung ke internet, tunggu **Siap digunakan tanpa internet**, tutup semua tab dan jendela ZISWAF, lalu buka kembali dari ikon. Jangan menghapus data situs.

### Menguji registrasi awal Offline

Gunakan data contoh dan profil browser uji tersendiri. Satu instalasi hanya dapat didaftarkan sekali. Profil atau origin lain dapat memiliki penyimpanan yang berbeda. Tidak ada reset di aplikasi.

1. Buka [Offline lokal](http://localhost:4174/) atau [pratinjau HTTPS](https://amilin-off.exposia.web.id/), tunggu status siap, lalu matikan jaringan. Pilih **Daftar**. Muat ulang `/daftar` untuk memeriksa akses tanpa internet.
2. Isi nama masjid atau lembaga dan alamat. Nomor telepon atau WhatsApp opsional. Isi nama lengkap Superadmin dan username tanpa spasi. Ketik kata sandi dua kali. Gunakan minimal 6 karakter, termasuk huruf besar, huruf kecil dan angka. Simbol boleh dipakai.
3. Pilih **Daftar sekarang** dan pastikan muncul **Pendaftaran berhasil**. Buka ulang aplikasi. Status **Akun lokal sudah terdaftar** menggantikan formulir pendaftaran, termasuk saat membuka `/daftar` langsung. Mulai Tahap 3.5, halaman ini juga menampilkan **Masuk ke akun lokal**.
4. Untuk uji lokal di DevTools, periksa satu baris di masing-masing tabel `settings`, `users`, `local_credentials` dan `audit_logs`. Periksa sebelum mencoba login. Hanya `local_credentials` memuat hasil derivasi kata sandi. Kecualikan seluruh tabel ini dari cadangan JSON. Jangan membagikan isinya.

Jika data lama terdeteksi tanpa identitas organisasi yang lengkap, aplikasi mengunci pendaftaran. Pertahankan data situs. Periksa versi aplikasi dan penyimpanan sebelum mencoba lagi.

### Menguji login dan sesi lokal

Gunakan [pratinjau Offline](https://amilin-off.exposia.web.id/) atau build lokal Tahap 3.7 dan sesudahnya. Akun yang dibuat dengan versi 3.4 tetap dapat digunakan pada profil browser dan alamat yang sama. Di perangkat bersama, jangan menyimpan kata sandi saat browser menawarkannya.

1. Tunggu **Siap digunakan tanpa internet**, lalu putuskan jaringan. Bila instalasi masih kosong, daftarkan organisasi dan akun contoh. Pendaftaran tidak langsung membuat sesi.
2. Di **Masuk ke akun lokal**, coba kata sandi yang salah. Pastikan kolom kata sandi kosong kembali dan identitas petugas belum muncul. Masuk dengan username dan kata sandi yang benar. Kapitalisasi username boleh berbeda. Spasi dan kapitalisasi kata sandi harus persis sama.
3. Setelah aplikasi memeriksa profil, pastikan **Dashboard Offline** menampilkan **Sesi aktif**, nama petugas, peran dan organisasi. Buka tab kedua pada alamat yang sama. Tab kedua harus meminta login, sedangkan sesi pertama tetap aktif. Tidak ada batas waktu saat aplikasi dibiarkan terbuka.
4. Pilih **Keluar** di tab pertama. Masuk ulang dan uji juga muat ulang serta tutup dan buka kembali aplikasi. Setiap kali, pastikan aplikasi meminta login dan pendaftaran tetap terkunci. Keluar dari setiap tab sebelum perangkat berpindah tangan.
5. Periksa `audit_logs` sesuai Bagian 7.7. Menutup atau memuat ulang halaman mengakhiri sesi tanpa membuat catatan keluar manual.

Jalankan `npm test -- authentication.test` untuk menguji autentikasi lokal. Setelah ketiga build tersedia, jalankan `npm run test:browser -- tests/authentication.spec.ts` untuk menguji form, sesi dan penanganan kegagalan audit.

### Menguji Pengaturan Offline pada Tahap 3.6

Gunakan [pratinjau Offline](https://amilin-off.exposia.web.id/) atau build lokal dengan profil uji terpisah. Matikan jaringan sesudah muncul **Siap digunakan tanpa internet**. Untuk mencoba beberapa peran, buka dua tab pada profil yang sama dan masuk secara terpisah.

1. Masuk sebagai Superadmin. Buka **Pengaturan → Pengguna → Tambah pengguna**. Buat akun Staf/Panitia Amil, lalu coba username yang sama dengan kapitalisasi berbeda. Pastikan hanya ada satu akun baru.
2. Masuk sebagai Staf di tab kedua dan buka **Izin saya**. Pastikan hanya dua izin pencatatan yang tampil. Kembali ke tab pertama, pilih **Master izin**, centang **Lihat laporan** untuk Staf, lalu pilih **Simpan izin**. Periksa perubahan di tab kedua. Izin ini baru dapat dipakai untuk melihat laporan pada Tahap 5.
3. Pilih **Pengguna → Edit** pada akun Staf. Ubah perannya menjadi Admin dan simpan. Tab kedua harus meminta login ulang. Nonaktifkan akun tersebut dan pastikan login ditolak. Aktifkan kembali dan periksa apakah akun bisa masuk dengan kata sandi yang sama. Peran dan status akun sendiri terkunci.
4. Pilih **Organisasi**, perbarui nama, alamat atau telepon dan pilih **Simpan identitas**. Tutup pengaturan dan periksa nama organisasi yang tampil. Muat ulang tanpa jaringan, masuk lagi, lalu periksa pengguna, izin dan identitas yang tersimpan.

Lihat Bagian 7.5 dan 8.7 dokumen arsitektur. Pada instalasi lama, izin awal dibaca tanpa penulisan. Setelah **Simpan izin**, tabel `settings` menyimpan matriks dalam satu baris `role_permissions` di samping baris `organization`. Setiap operasi berikutnya harus memanggil `requirePermission` di dalam transaksi yang sama dengan tindakan yang dilindungi.

Jalankan `npm test -- offlinePermissions settings.test` untuk memeriksa aturan izin dan integritas data. Setelah build, jalankan `npm run test:browser -- tests/settings.spec.ts` untuk memeriksa antarmuka dan perubahan antartab.

### Menguji Dashboard Offline pada Tahap 3.7

Gunakan [pratinjau Offline](https://amilin-off.exposia.web.id/) atau [build lokal](http://localhost:4174/) dengan profil uji terpisah dan data contoh. Jika masih melihat tampilan 3.6, buka aplikasi saat terhubung ke internet, tutup seluruh tab dan jendela ZISWAF, lalu buka kembali dari ikon.

1. Tunggu **Siap digunakan tanpa internet**. Putuskan koneksi. Daftarkan instalasi kosong atau pakai akun uji yang sudah ada. Masuk sebagai Superadmin. Di **Dashboard Offline**, periksa nama, organisasi, peran, status sesi dan keterangan **Tanpa jaringan**.
2. Periksa **Ringkasan ZISWAF**. Kartu **Penerimaan** dan **Penyaluran** menjelaskan jenis pencatatan. Belum ada tombol transaksi atau nilai laporan. Buka **Pengaturan** dan tambahkan Staf.
3. Di tab lain, masuk sebagai Staf dan buka **Izin saya**. Kembali ke tab Superadmin. Di **Master izin**, matikan **Catat penyaluran** untuk Staf dan simpan. Di tab Staf, pastikan hanya kartu **Penerimaan** yang tersisa. Matikan juga **Catat penerimaan**. Staf tetap bisa masuk dan keluar. Aplikasi menjelaskan bahwa peran ini belum mendapat izin pencatatan.
4. Aktifkan kembali izin uji. Sambungkan dan putuskan jaringan. Pastikan keterangan jaringan berubah dan sesi tetap aktif. Tutup seluruh jendela browser dan buka kembali tanpa jaringan. Pastikan aplikasi meminta login dan memakai akun serta izin terakhir. Ulangi dengan **Muat ulang** dan **Keluar**.
5. Pada HP fisik, ulangi lewat ikon PWA dalam mode pesawat dengan Wi-Fi mati. Catat model HP, browser, keberhasilan pemasangan, pembukaan ulang, login dan perubahan izin. Jangan menghapus data situs ketika memperbarui aplikasi.

Jalankan `npm run test:browser -- tests/dashboard.spec.ts` setelah ketiga build tersedia. Playwright memakai profil Chromium sementara untuk memeriksa pembukaan ulang setelah proses browser ditutup. Uji ini terpisah dari pemasangan lewat sistem operasi HP.

### Menguji kategori Offline pada Tahap 4.1

Gunakan [pratinjau HTTPS](https://amilin-off.exposia.web.id/) atau [build lokal](http://localhost:4174/) dengan data contoh. Untuk instalasi 3.7, ikuti petunjuk pembaruan di atas. Akun dan pengaturan lama tetap tersedia pada alamat dan profil browser yang sama.

1. Tunggu **Siap digunakan tanpa internet** dan putuskan jaringan. Masuk sebagai Superadmin. Buka **Pengaturan → Kategori**. Periksa enam kategori aktif dan jenis aset masing-masing.
2. Nonaktifkan **Wakaf** lalu pilih **Simpan kategori**. Tutup pengaturan. Wakaf hilang dari daftar aktif di dashboard. Muat ulang dan masuk lagi. Periksa status Wakaf dan aktifkan kembali dengan tombol yang sama.
3. Masuk sebagai Staf atau Admin di tab lain. Petugas dengan izin pencatatan melihat perubahan di dashboard. Hanya Superadmin memiliki menu pengelolaan kategori. Coba juga menonaktifkan semua kategori dan periksa peringatannya.
4. Buka formulir kategori di dua tab Superadmin sebelum menyimpan. Setelah menyimpan di satu tab, coba simpan perubahan di tab kedua. Pilih **Muat data terbaru** untuk memeriksa hasil tab pertama sebelum mengedit lagi.

Tabel `categories` kosong sampai ada perubahan pertama. Setiap penyimpanan yang mengubah status menulis enam baris dengan satu revisi dan satu peristiwa `categories.updated` di `audit_logs`. Nama dan jenis aset ada di katalog bersama. Formulir transaksi belum tersedia.

Jalankan `npm test -- categories offlinePermissions settings.test` untuk memeriksa aturan kategori, hak akses dan penyimpanan. Setelah ketiga build tersedia, jalankan `npm run test:browser -- tests/categories.spec.ts`.

### Memeriksa database Offline

Gunakan profil browser uji tersendiri dan build lokal pada port 4174. Di DevTools, buka **Application → IndexedDB → exposia-ziswaf-offline**. Periksa sepuluh tabel. Tahap 3.5–4.1 tetap menggunakan skema yang sama dengan 3.4. Saat pertama dibuka, hanya `app_meta` yang berisi data. Pastikan `installation_id` tidak berubah saat dimuat ulang tanpa jaringan dan `schema_version` bernilai 3. Landing dan Online tidak membuat database ini.

Jika migrasi menunggu, tutup tab ZISWAF lain. Jika database tidak dapat dibuka, periksa izin penyimpanan dan ruang kosong, lalu muat ulang. Jangan menghapus data situs. Penolakan izin penyimpanan persisten tidak memblokir IndexedDB. Data dapat hilang jika browser membebaskan ruang, data situs dihapus, atau perangkat rusak.

Jalankan `npm test -- adapters/offline/database` untuk menguji pembuatan database, migrasi dan pembatalan perubahan saat terjadi kesalahan. Versi 1 hanya digunakan sebagai dasar migrasi internal. Untuk perubahan skema, tambahkan versi baru, perbarui pemeriksaan versi native dan uji data lama serta instalasi baru sesuai Bagian 8.5 dan 8.6 dokumen arsitektur.

### Menyiapkan pratinjau Offline di Cloudflare

1. Setelah pengujian, salin **isi** `apps/offline/dist/` ke direktori paket kosong. Pertahankan struktur `assets/`, ikon dan `_headers`. Di akar paket, salin `index.html` menjadi `daftar.html` setiap kali membuat paket. Dengan begitu, `/daftar` bisa dibuka langsung sebelum Service Worker aktif.
2. Kemas berkas di direktori tersebut menjadi ZIP tanpa folder pembungkus, lalu unggah ke Worker `amilin-offline`. Gunakan `/` untuk **Assets directory**, `auto-trailing-slash` untuk **HTML handling** dan `none` untuk **Not found handling**. Jangan mengalihkan permintaan aset yang hilang ke halaman HTML.
3. Setelah deployment, periksa versi aktif dan trafik. Buka [halaman pendaftaran](https://amilin-off.exposia.web.id/daftar) di profil uji, muat ulang, lalu pilih **Kembali**. Pastikan status siap dan tautan **Daftar** tampil pada instalasi kosong. Uji pembaruan dan akses tanpa jaringan dari ikon aplikasi. Pada instalasi yang sudah terdaftar, periksa login di `/` dan pengalihan dari `/daftar` ke `/`.

## Pemeriksaan

```sh
npm run check
npx playwright install chromium --only-shell
npm run test:browser
```

- `npm run check` menjalankan pemeriksaan format, lint, tipe, unit test, dan ketiga build secara berurutan. Gunakan `npm run format` untuk merapikan kode.
- `npm test` menjalankan pengujian konfigurasi tujuan navigasi, domain, validasi dan adapter Offline di Node. Uji database memakai `fake-indexeddb` secara terisolasi.
- `npm run test:browser` menguji hasil build. Kosongkan port 4173 sampai 4175. Playwright menjalankan server pratinjau serta Chromium untuk desktop, tablet, dan HP emulasi. Instal Chromium cukup sekali untuk versi Playwright yang dipakai. Jika tersedia Chromium lokal yang kompatibel, tetapkan `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` ke lokasi executable sebagai pengganti langkah instalasi browser.

## Batas kode

- `apps/` memuat tiga entry point beserta rute masing-masing.
- `packages/shared-ui/` memuat kerangka Vue, Bootstrap, dan fungsi pemasangan router serta Pinia. Setiap pemanggilan membuat instans baru.
- `packages/domain/` menyimpan tipe serta daftar nilai yang disetujui. Modul ini independen dari browser dan penyimpanan.
- `packages/validation/` menggunakan Zod untuk memeriksa nilai yang masuk. Uji unit berada di sebelah skema.
- `packages/application/` memvalidasi registrasi dan login, menyiapkan data awal, serta memeriksa akun dan perubahan akses.
- `adapters/offline/auth/` menjalankan derivasi dan pemeriksaan kata sandi dengan Web Crypto.
- `adapters/offline/database/` mengelola Dexie, migrasi, registrasi atomik, pembacaan akun, pemeriksaan izin, pengaturan, audit dan permintaan penyimpanan persisten. Komponen Vue membaca status melalui modul aplikasi.
- `apps/offline/session.ts` menyimpan identitas sesi di memori Pinia untuk tab aktif.
- `tests/` berisi pemeriksaan lintas aplikasi pada hasil build, termasuk IndexedDB di Chromium.
