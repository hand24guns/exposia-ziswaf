# EXPOSIA ZISWAF
## Product Requirements & Technical Architecture
**Dokumen dasar pengembangan | Versi 1.15.1 | 2 Januari 2027**

**Tahap 3 ditutup. Tahap 4.1 sudah tayang di [pratinjau Offline](https://amilin-off.exposia.web.id/).** Enam kategori aktif sejak awal. Hanya Superadmin dapat menonaktifkan dan mengaktifkannya kembali melalui **Pengaturan → Kategori**. Riwayat tetap tersimpan. Lihat Bagian 5.6, 8.8 dan 13.

Pengujian pada HP fisik masih terbuka. Tahap 4.2 akan membahas data pemberi dan penerima. Formulir transaksi menyusul pada Tahap 4. Pekerjaan Online dimulai pada Tahap 7.

---

## 1. Tujuan Dokumen

Dokumen ini menjadi acuan utama pengembangan EXPOSIA ZISWAF. Dokumen mencakup keputusan produk, kebutuhan fungsional, alur pengguna, arsitektur aplikasi, model data, aturan bisnis, keamanan, serta tahapan implementasi.

AI Agent yang mengembangkan proyek wajib membaca dokumen ini sebelum membuat atau mengubah kode. Jika ada keputusan baru, perbarui dokumen ini agar tetap menjadi *single source of truth*.

## 2. Ringkasan Produk

**EXPOSIA ZISWAF** adalah aplikasi pencatatan dan pengelolaan administrasi ZISWAF yang sederhana, praktis, dan dapat digunakan dalam dua cara:

1. **Offline Edition**: aplikasi PWA dengan data tersimpan secara lokal pada perangkat pengguna.
2. **Online Edition**: aplikasi berbasis cloud, mendukung banyak organisasi/tenant dan akses dari beberapa perangkat.

Keduanya menggunakan satu fondasi domain dan business logic bersama, tetapi memiliki entry point, autentikasi, serta adapter penyimpanan yang berbeda.

Prinsip produk:
- Mudah digunakan oleh pengelola ZISWAF dengan kemampuan teknis beragam.
- Pencatatan penerimaan dan penyaluran harus jelas serta dapat ditelusuri.
- Tidak mencampur satuan aset yang berbeda dalam laporan.
- Offline tidak bergantung pada koneksi internet setelah aplikasi berhasil dipasang dan dibuka pertama kali.
- Tidak ada sinkronisasi otomatis antara Offline dan Online.
- Pemindahan data dilakukan secara manual melalui file JSON.
- Data transaksi tidak dihapus permanen sebagai tindakan operasional biasa; gunakan pembatalan/void dan audit trail.

### 2.1 Tampilan desktop, tablet, dan HP

Desktop menjadi prioritas desain dan pengujian. Landing page serta kedua edisi aplikasi tetap responsif di tablet dan HP.

- **Desktop.** Manfaatkan lebar layar agar petugas mudah membandingkan data, mengisi formulir dan membaca tabel. Urutan fokus mengikuti alur kerja dengan keyboard.
- **Tablet dan HP.** Sesuaikan navigasi, jumlah kolom dan susunan formulir dengan lebar layar. Jaga agar tombol utama mudah disentuh dan keterangan kesalahan tetap terlihat.
- **Tabel dan laporan.** Pertahankan akses ke rincian, satuan dan tindakan penting pada layar kecil. Jika tabel perlu digulir mendatar, batasi gulir pada area tabel.

## 3. Struktur Domain dan Deployment

Pemilik menetapkan ketiga alamat produksi pada 31 Desember 2026. Pemilik mengizinkan penggunaan alamat produksi sebagai staging sementara untuk peninjauan Tahap 2, pengujian Offline pada Tahap 3.1–3.7 dan pengujian kategori pada Tahap 4.1 sesuai Bagian 3.6. Persiapan rilis operasional tetap di Tahap 8.

| Target | Alamat produksi | Peran |
|---|---|---|
| Landing page | `https://amilin.exposia.web.id` | Informasi produk, pilihan edisi dan form login Online di `/login` |
| Offline Edition | `https://amilin-off.exposia.web.id` | PWA dengan penyimpanan lokal |
| Online Edition | `https://amilin-on.exposia.web.id` | Aplikasi cloud untuk banyak organisasi |

Semua distribusi melalui iklan, QR code, WhatsApp, atau media sosial diarahkan ke landing page utama.

### 3.1 Landing page

Landing page adalah situs publik untuk:
- Menjelaskan manfaat dan fitur EXPOSIA ZISWAF.
- Menampilkan pilihan Offline dan Online.
- Menyediakan panduan penggunaan dan instalasi.
- Mengarahkan pengguna Online ke form login.
- Menjadi tujuan utama campaign dan promosi.

Atur tujuan navigasi sesuai lingkungan. Tombol **Gunakan Online** membuka form login. Tampilkan tautan **Daftar** di dalam form tersebut agar pengguna baru dapat membuka halaman registrasi.

| Tindakan | Uji lokal | Produksi |
|---|---|---|
| **Gunakan Offline** di landing page | `http://localhost:4174/` | `https://amilin-off.exposia.web.id/` |
| **Gunakan Online** di landing page | `http://localhost:4173/login` | `https://amilin.exposia.web.id/login` |
| **Daftar** di form login | `http://localhost:4175/register` | `https://amilin-on.exposia.web.id/register` |

Pisahkan konfigurasi lokal, pratinjau dan produksi. Saat pengguna membuka atau memuat ulang `/login` secara langsung, tampilkan form login dengan tautan **Daftar**.

Landing page tidak perlu mendeteksi apakah PWA sudah terpasang. Browser tidak menyediakan cara universal dan andal untuk mendeteksi instalasi PWA pada origin lain.

#### Kontak WhatsApp

- Tampilkan tombol WhatsApp mengambang di kanan bawah beranda saja. Sesuaikan ukuran dan jarak tepi untuk desktop, tablet dan HP. Dahulukan akses ke pilihan edisi dan panduan pemasangan.
- Panel hanya terbuka atas tindakan pengunjung. Pengunjung dapat menulis draf, lalu memilih **Lanjut ke WhatsApp** untuk membuka [0819 9810 9662](https://wa.me/6281998109662). Pengiriman dan balasan berlangsung di WhatsApp. Browser tanpa dukungan Popover mendapat tautan langsung.
- Simpan draf hanya dalam memori halaman. Saat pengunjung melanjutkan, sertakan draf dalam parameter `text` pada tautan WhatsApp. Jangan memuat skrip eksternal, iframe atau layanan percakapan saat halaman dibuka. Hormati preferensi pengurangan gerakan.

### 3.2 Offline Edition

- Pertahankan origin produksi `https://amilin-off.exposia.web.id` untuk instalasi PWA dan akses berikutnya.
- Berbentuk PWA dan dapat di-install.
- Data operasional disimpan di IndexedDB pada perangkat lokal.
- Menggunakan autentikasi lokal.
- Setelah aplikasi shell berhasil di-cache, fitur operasional dapat digunakan tanpa internet.
- Tidak mengirim data operasional ke cloud.
- Backup dan perpindahan data dilakukan manual menggunakan JSON.
- Pengguna dapat membuka aplikasi melalui ikon PWA tanpa kembali ke landing page.

PWA membutuhkan koneksi pada akses awal untuk memuat aplikasi dan memasang cache. Stabilitas origin sangat penting karena IndexedDB dan Service Worker terikat pada origin.

### 3.3 Online Edition

- Form login berada di `https://amilin.exposia.web.id/login`. Registrasi dan dashboard tetap berada di `https://amilin-on.exposia.web.id`.
- Server Online menangani autentikasi, sesi dan pemeriksaan keanggotaan organisasi.
- Mendukung banyak tenant/organisasi.
- Data disimpan di cloud.
- Dapat diakses dari beberapa perangkat.
- Seluruh otorisasi tenant dilakukan di server.
- Browser tidak boleh menjadi sumber kebenaran untuk `tenant_id`.

### 3.4 Satu repository, tiga deployment target

Gunakan satu repository dengan shared domain logic dan business logic. Landing page, Offline PWA, dan Online app memiliki entry point/build target terpisah.

Jangan memaksakan ketiganya menjadi satu aplikasi runtime yang memilih mode melalui satu konfigurasi lokal. Pemisahan origin memberi batas yang lebih jelas untuk storage, service worker, autentikasi, dan deployment.

### 3.5 Akses Cloudflare menurut tahap

Pada Tahap 0, tim memetakan kebutuhan akses. Hak akun Cloudflare, status zona dan koneksi ke GitHub belum diverifikasi. Tidak ada perubahan DNS atau deployment pada tahap ini.

| Kapan | Layanan | Akses dan pemeriksaan |
|---|---|---|
| Tahap 1–6 | Pengembangan lokal di workspace cloud | Build dan pengujian lokal ketiga target dapat berlangsung tanpa kredensial produksi. |
| Setelah Tahap 2 | Peninjauan langsung di Cloudflare | Periksa akun, zona, izin Worker serta konflik pada setiap hostname sebelum memasang aset statis dan Custom Domain sesuai Bagian 3.6. |
| Tahap 7 | Workers dan D1 untuk Online | Uji API dan migrasi dengan D1 lokal lebih dulu. Jika memakai D1 jarak jauh, minta akses baca untuk pemeriksaan atau `D1 Edit` untuk membuat basis data dan menerapkan migrasi pada akun tujuan. Pisahkan data uji dari data produksi. |
| Tahap 8 | Workers dan Static Assets | Verifikasi akun tujuan dan izin mengunggah Worker beserta asetnya, termasuk `Workers Scripts Edit`. Periksa konfigurasi build dan direktori hasil build tiap target. |
| Tahap 8 | D1 produksi | Hubungkan D1 melalui binding pada Worker Online saja. Verifikasi basis data sasaran dan cadangan sebelum migrasi. Landing page dan Offline tidak memerlukan akses D1. |
| Tahap 8 | Custom Domains dan HTTPS | Pastikan zona `exposia.web.id` aktif di akun tujuan dan pengelola memiliki hak memasang domain. Periksa catatan DNS yang sudah ada, terutama konflik CNAME. Pemasangan Custom Domain dapat membuat catatan DNS dan menerbitkan sertifikat. |

**Opsi integrasi GitHub.** Workers Builds dapat menghubungkan satu repositori publik ke tiga Worker dengan konfigurasi build terpisah. Jika dipilih, batasi akses aplikasi Cloudflare Workers & Pages di GitHub ke `hand24guns/exposia-ziswaf`. Akses tersebut terpisah dari akses untuk mengirim commit dokumentasi.

- Tentukan direktori kerja, perintah build dan berkas yang memicu build untuk tiap target. Sertakan paket bersama yang dipakai dan kecualikan perubahan yang hanya menyentuh `docs/`.
- Untuk uji di HP, gunakan tautan pratinjau HTTPS dengan data uji. Pertahankan origin produksi Offline agar data pengguna tetap dapat diakses.
- Tinjau izin token build, cakupan akun, cabang rilis dan aturan publikasi sebelum mengaktifkan integrasi. Jangan simpan token dalam repositori atau kode frontend. Aktifkan deployment produksi hanya pada tahap rilis yang disetujui.

Rujukan teknis Cloudflare untuk [Workers dan Static Assets](https://developers.cloudflare.com/workers/static-assets/), [D1](https://developers.cloudflare.com/d1/get-started/), [izin API](https://developers.cloudflare.com/fundamentals/api/reference/permissions/), [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [integrasi GitHub](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/), [konfigurasi Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) dan [build monorepo](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/).

### 3.6 Peninjauan langsung di Cloudflare

Pada 31 Desember 2026 pemilik memajukan deployment tampilan Tahap 2 untuk ditinjau tanpa menyiapkan laptop. Gunakan hasil pengujian yang sudah digabungkan ke `main` dan alamat produksi sebagai staging sementara.

- Sajikan aset statis landing dan form `/login` melalui Cloudflare Workers Static Assets. Tujuan Offline dan Online pada Bagian 3.1 tetap terpisah. Pada Tahap 2, tujuan Offline dan Online hanya menampilkan kerangka dan halaman penanda.
- Unggah hanya hasil build untuk masing-masing target. Periksa akses HTTPS, kedua tombol, tautan **Daftar** serta akses langsung dan muat ulang `/login` dan `/register`. Jangan menimpa layanan yang sudah ada pada hostname tujuan.
- Selama peninjauan Tahap 2, gunakan data contoh, minta mesin pencari tidak mengindeks halaman dan ingat bahwa URL dapat dibuka publik. Jangan mengaktifkan penyimpanan operasional, D1, autentikasi atau pendaftaran akun.
- Keputusan ini mengizinkan pengujian langsung. Verifikasi keberhasilan deployment dari status di Cloudflare dan pengujian URL. Uji rilis produksi secara menyeluruh tetap mengikuti Tahap 8.

**Uji pemasangan di HP pada 1 Januari 2027.** Pemilik mengizinkan deployment Tahap 3.1–3.2 ke Worker `amilin-offline` pada `https://amilin-off.exposia.web.id/`. Gunakan hasil build Offline yang telah diuji. Selaraskan petunjuk di `amilin-landing` dengan kemampuan pratinjau. Pertahankan pembatasan indeks mesin pencari. Jangan mengubah Worker Online, DNS atau binding basis data.

Service Worker hanya mengontrol origin Offline dengan cakupan `/`. Simpan halaman awal dan aset build lokal yang diperlukan, termasuk ikon dan manifest. Jangan menyimpan permintaan operasional, menyentuh cache aplikasi lain, atau menambahkan sinkronisasi. Tampilkan kesiapan setelah cache tersedia dan, sejak Tahap 3.3, setelah database lokal lulus pemeriksaan. Jika persiapan gagal, beri petunjuk untuk mencoba lagi dengan internet. Pemasangan dan kesiapan tanpa jaringan adalah dua status terpisah.

**Uji penyimpanan dan registrasi Offline pada 1 Januari 2027.** Pemilik menyetujui penggabungan Tahap 3.3–3.4 ke `main` dan deployment ke `amilin-offline`. Pratinjau mengizinkan pendaftaran awal pada penyimpanan lokal sesuai Bagian 7.6. Gunakan data contoh di profil browser uji tersendiri karena aplikasi belum menyediakan reset. Versi yang tayang pada tahap ini belum menyediakan login dan sesi lokal. Hasil pemeriksaan tercatat di Bagian 13.

**Uji login Offline pada 1 Januari 2027.** Pemilik menyetujui commit, penggabungan Tahap 3.5 ke `main` dan deployment ke Cloudflare. Worker `amilin-offline` menyediakan login, logout dan sesi lokal. Worker `amilin-landing` memuat panduan yang sesuai. Untuk memperbarui instalasi 3.4, buka aplikasi saat terhubung ke internet, tutup semua tab dan jendela aplikasi, lalu buka kembali dari ikon. Pertahankan data situs agar akun tetap tersedia.

**Uji pengaturan Offline pada 1 Januari 2027.** Pemilik menyetujui commit, push, penggabungan Tahap 3.6 ke `main` dan deployment ke Cloudflare. Hanya Worker `amilin-offline` menerima paket baru. Gunakan profil uji terpisah untuk memeriksa pergantian petugas dan perubahan izin. Lihat Bagian 7.5 dan 13.

**Uji dashboard Offline pada 2 Januari 2027.** Pemilik menyetujui commit, push, penggabungan Tahap 3.7 ke `main` dan deployment ke Cloudflare. Hanya Worker `amilin-offline` menerima paket baru. Pengujian memakai data contoh. Periksa kartu di dashboard sesuai izin petugas dan coba buka kembali aplikasi tanpa jaringan. Lihat Bagian 7.8 dan 13.

**Uji kategori Offline pada 2 Januari 2027.** Pemilik menyetujui commit dan deployment Tahap 4.1. Hanya Worker `amilin-offline` menerima paket baru. Untuk memperbarui instalasi 3.7, buka aplikasi dengan internet, tunggu **Siap digunakan tanpa internet**, tutup semua tab dan jendela ZISWAF lalu buka kembali dari ikon. Jangan hapus data situs. Dengan akun uji Superadmin, periksa **Pengaturan → Kategori** dan daftar kategori aktif di dashboard.

## 4. Alur Pengguna

### 4.1 Pengguna Offline

1. Pengguna membuka landing page di `https://amilin.exposia.web.id`.
2. Memilih **Gunakan Offline**.
3. Di produksi, pengguna diarahkan ke `https://amilin-off.exposia.web.id/`.
4. Dengan koneksi internet, pengguna memasang aplikasi melalui dialog browser atau mengikuti petunjuk sesuai perangkat.
5. Buka dari ikon aplikasi saat masih terhubung. Tunggu sampai muncul **Siap digunakan tanpa internet**. Pengguna dapat menutup aplikasi, memutus jaringan dan membukanya kembali melalui ikon.
6. Sampai Tahap 3.3, layar yang terbuka adalah pratinjau Offline. Pastikan halaman dan status siap tetap muncul dalam mode pesawat dengan Wi-Fi dimatikan. Pada versi 3.3, aplikasi juga memeriksa database lokal sebelum menyatakan siap.
7. Mulai Tahap 3.4, pilih **Daftar** pada instalasi kosong saat aplikasi siap. Isi identitas organisasi dan akun Superadmin sesuai Bagian 7.6. Pilih **Daftar sekarang**. Setelah **Pendaftaran berhasil**, aplikasi kembali ke halaman awal tanpa membuat sesi.
8. Saat aplikasi dibuka kembali, instalasi yang sudah terdaftar menampilkan **Akun lokal sudah terdaftar**. Membuka `/daftar` secara langsung mengembalikan pengguna ke halaman awal. Pada versi 3.4 alur berhenti di sini.
9. Mulai Tahap 3.5, setelah aplikasi siap, halaman awal instalasi terdaftar menampilkan **Masuk ke akun lokal**. Isi username dan kata sandi akun setempat, lalu pilih **Masuk**. Saat berhasil, periksa nama petugas, peran dan organisasi di layar **Sesi aktif**. Pada versi 3.5 dan 3.6, identitas ini muncul di panel akun.
10. Mulai Tahap 3.6, Superadmin memilih **Pengaturan** untuk menambah petugas, mengubah peran dan status akun, mengatur izin per peran atau memperbarui identitas organisasi. Admin dan Staf/Panitia Amil memilih **Izin saya** untuk memeriksa izin sendiri. Fitur transaksi, laporan dan cadangan mengikuti tahap masing-masing.
11. Mulai Tahap 3.7, setelah profil diperiksa, **Dashboard Offline** menggantikan panel akun di halaman utama. Periksa identitas, izin, status jaringan dan kesiapan aplikasi. Kartu **Penerimaan** dan **Penyaluran** hanya menunjukkan jenis pencatatan sesuai Bagian 7.8.
12. Pada build 4.1, petugas dengan izin penerimaan atau penyaluran melihat daftar kategori aktif di dashboard. Superadmin membuka **Pengaturan → Kategori**, memilih status lalu menekan **Simpan kategori**. Periksa hasilnya setelah keluar dari pengaturan.
13. Pilih **Keluar** sebelum berganti petugas. Ulangi di setiap tab yang masih aktif. Setelah keluar, menutup atau memuat ulang aplikasi, pengguna harus masuk lagi. Lihat Bagian 7.7.

Catatan:
- Jika pengguna kembali membuka landing page, tombol Offline tetap mengarah ke PWA yang sama.
- Jangan menjanjikan redirect otomatis berdasarkan status instalasi PWA.
- Sediakan instruksi instalasi sesuai browser/perangkat.

### 4.2 Pengguna Online

1. Pengguna membuka `https://amilin.exposia.web.id` dan memilih **Gunakan Online**.
2. Browser menampilkan form login di `https://amilin.exposia.web.id/login`.
3. Di form login, pengguna dapat masuk atau mendaftar.
   - **Sudah punya akun.** Isi form login lalu pilih **Masuk**.
   - **Belum punya akun.** Pilih **Daftar** untuk membuka `https://amilin-on.exposia.web.id/register`. Daftarkan organisasi dan akun administrator. Server memvalidasi data, membuat organisasi dan akun, lalu mengaitkan administrator dengan organisasi tersebut.
4. Setelah autentikasi dan pemeriksaan keanggotaan berhasil, pengguna masuk ke dashboard Online.

### 4.3 Migrasi Offline ke Online

Migrasi tidak menggunakan sinkronisasi otomatis.

1. Pada Offline, pengguna memilih Export Data.
2. Aplikasi menghasilkan file JSON.
3. Pengguna memindahkan file ke perangkat yang memiliki akses Online.
4. Pada Online, administrator memilih Import Data.
5. Server memvalidasi file dan memastikan pengguna berhak mengimpor ke tenant tersebut.
6. Pengguna memilih Restore atau Merge.
7. Aplikasi menampilkan ringkasan hasil dan konflik sebelum menyelesaikan proses.

## 5. Ruang Lingkup Fungsional

Aplikasi mencatat penerimaan dan penyaluran:

| Jenis | Aset yang diterima/disalurkan |
|---|---|
| Zakat fitrah | Beras atau uang |
| Zakat mal | Uang |
| Infak | Uang |
| Sedekah | Uang |
| Wakaf | Barang |
| Fidyah | Uang atau paket makanan |

Fitur utama:
- Dashboard ringkasan penerimaan dan penyaluran.
- Pencatatan muzakki/pemberi.
- Pencatatan penerimaan.
- Pencatatan mustahik/penerima.
- Pencatatan penyaluran.
- Pengelolaan kelompok penerima.
- Laporan dan filter periode/kategori/aset.
- Cetak laporan dan bukti pencatatan yang relevan.
- Export dan import JSON.
- Manajemen pengguna.
- Audit trail dan pembatalan transaksi.

### 5.1 Zakat fitrah

- Dapat dicatat dalam bentuk beras atau uang.
- Satu muzakki dapat membayarkan zakat untuk beberapa orang dalam satu transaksi.
- Jumlah orang yang ditanggung harus disimpan secara terpisah pada `covered_person_count`.
- Jumlah beras atau nominal uang tetap dicatat pada item transaksi.
- Jangan menyimpulkan jumlah orang hanya dari berat beras atau nominal uang.

### 5.2 Zakat mal, infak, sedekah

- Dicatat sebagai aset uang.
- Catat nominal dalam rupiah bulat sesuai Bagian 6.1.
- Jangan menggabungkan kategori dalam laporan tanpa rincian kategori yang tetap dapat ditelusuri.

### 5.3 Wakaf

- Dicatat sebagai barang.
- Simpan nama barang, kuantitas, satuan, dan keterangan.
- Jangan memaksa semua barang menjadi nilai uang.
- Jika nilai taksiran kelak diperlukan, jadikan field terpisah dan opsional, bukan pengganti kuantitas barang.

### 5.4 Fidyah

- Dapat dicatat dalam bentuk uang atau paket makanan.
- Untuk makanan, simpan nama item, kuantitas, dan satuan/paket.
- Laporan harus membedakan uang dan makanan.

### 5.5 Penerima individu dan kelompok

Penyaluran dapat dicatat:
- Kepada satu individu; atau
- Kepada kelompok penerima.

Sistem harus menyimpan snapshot nama penerima/kelompok pada transaksi agar perubahan master data di kemudian hari tidak mengubah histori transaksi.

### 5.6 Master kategori Offline

Pada 2 Januari 2027 pemilik menetapkan bahwa keenam kategori di Bagian 5 aktif sejak awal. Hanya Superadmin dapat menonaktifkan atau mengaktifkan kembali kategori. Pertahankan seluruh riwayat beserta rincian transaksi dan audit.

- Pengaturan berlaku untuk penerimaan dan penyaluran pada instalasi setempat. Nama dan pilihan aset mengikuti tabel di Bagian 5. Pengaturan hanya mengubah status. Aplikasi tidak menyediakan penambahan, penggantian nama atau penghapusan kategori.
- Dashboard menampilkan nama kategori aktif bagi petugas yang memiliki setidaknya satu izin pencatatan. Perubahan yang disimpan memperbarui dashboard melalui mekanisme antartab di Bagian 7.7.
- Pada 4.1, Superadmin dapat menonaktifkan seluruh kategori. Aplikasi memperingatkan dampaknya sebelum penyimpanan dan menampilkan keadaan kosong di dashboard. Izin petugas tetap sama.
- Untuk transaksi baru, baca ulang status kategori di dalam transaksi database bersama pemeriksaan izin. Gunakan daftar kategori lengkap saat membaca riwayat, termasuk yang sudah nonaktif. Aturan status ini tidak mengubah ketentuan laporan transaksi void di Bagian 6.

## 6. Aturan Bisnis dan Integritas Data

1. Setiap transaksi memiliki UUID.
2. Transaksi memiliki arah `receipt` atau `distribution`.
3. Kategori menentukan jenis aset yang diperbolehkan.
4. Satu transaksi dapat memiliki satu atau beberapa item jika sesuai aturan kategori.
5. Transaksi dan item-nya harus disimpan dalam satu transaksi database atomik.
6. Jangan menghapus transaksi secara permanen dalam alur operasional normal. Gunakan status `void` dengan alasan dan audit log.
7. Setiap perubahan penting harus dapat ditelusuri melalui audit log.
8. Gunakan snapshot nama pihak pada transaksi.
9. Validasi aturan bisnis dilakukan pada service/domain layer, bukan hanya di UI.
10. Offline IndexedDB tidak memiliki foreign key enforcement seperti relational DB. Integritas referensial harus diperiksa pada service layer.
11. Laporan uang, beras, barang, dan makanan harus dipisahkan menurut jenis aset dan satuan. Jangan menjumlahkan satuan yang tidak sebanding menjadi satu total.
12. Perhitungan laporan harus mengecualikan transaksi berstatus `void`, kecuali laporan audit khusus.

### 6.1 Nominal uang

Pada 31 Desember 2026 pemilik menetapkan rupiah Indonesia (IDR) sebagai mata uang kedua edisi. Simpan setiap nominal dalam satuan satu rupiah. Tolak pecahan dan jangan membulatkan secara otomatis.

Tipe domain `Rupiah` menggunakan bilangan bulat dalam rentang aman JavaScript. Skema `rupiahSchema` memeriksa nilai numerik tanpa mengubah teks, memotong desimal, atau membulatkan nilai. Saat membuat formulir dan impor, periksa input asli sebelum konversi yang dapat menghilangkan pecahan. Ketentuan ini hanya berlaku untuk uang. Kuantitas dan satuan aset lain tetap terpisah. Penetapan besaran zakat mengikuti keputusan tersendiri pada Tahap 4.

## 7. Arsitektur Teknis

### 7.1 Stack yang disepakati

| Area | Teknologi |
|---|---|
| Frontend | Vue 3 Composition API |
| Bahasa | TypeScript |
| Build | Vite |
| UI | Bootstrap 5 |
| Icon | Bootstrap Icons |
| Routing | Vue Router |
| State | Pinia |
| Validasi | Zod |
| Offline database | IndexedDB melalui Dexie |
| PWA | vite-plugin-pwa / Service Worker |
| Cloud hosting/API | Cloudflare Workers |
| Static assets | Cloudflare Workers Static Assets |
| Online database | Cloudflare D1 |
| Cetak | Browser Print API |
| Backup | JSON |

Versi dependency harus dipilih dan dikunci berdasarkan kompatibilitas saat implementasi. Jangan mengarang versi paket atau mengubah stack tanpa alasan teknis dan persetujuan.

### 7.2 Batas arsitektur

Gunakan pemisahan:
- `core/domain`: entity, value object, aturan, dan kontrak.
- `core/services`: use case dan business logic.
- `adapters/offline`: Dexie, repository lokal, dan autentikasi lokal.
- `adapters/online`: API client, repository cloud, dan autentikasi server.
- `apps/landing`: landing page dan tampilan form login di `/login`, termasuk tautan **Daftar**.
- `apps/offline`: entry point PWA.
- `apps/online`: registrasi di `/register` dan aplikasi Online.
- `worker`: API backend Cloudflare Workers.

Komponen Vue tidak boleh mengakses Dexie secara langsung dan tidak boleh memanggil `fetch` untuk operasi bisnis secara tersebar. Arahkan melalui service/repository dan adapter.

Gunakan kontrak storage/repository bersama agar use case domain dapat digunakan oleh Offline dan Online. Namun jangan memaksakan perilaku yang sebenarnya berbeda antara storage lokal dan API cloud.

### 7.3 Online multi-tenant

Untuk tahap awal, gunakan satu database D1 dengan `tenant_id` pada tabel yang relevan, kecuali hasil analisis skala dan isolasi membuktikan perlu pendekatan lain.

Ketentuan wajib:
- Server menentukan tenant berdasarkan sesi dan membership terautentikasi.
- Jangan percaya `tenant_id` dari request browser tanpa validasi otorisasi.
- Setiap query data tenant harus memiliki pembatasan tenant.
- Periksa membership dan role pada setiap operasi yang memerlukan otorisasi.
- Terapkan unique constraint yang tenant-aware jika diperlukan.
- Audit aktivitas penting.
- Jangan pernah mengembalikan data tenant lain.

### 7.4 Offline storage dan autentikasi

- Gunakan Dexie untuk IndexedDB.
- Gunakan transaksi Dexie untuk menyimpan transaksi beserta item.
- Minta persistent storage melalui Storage API bila tersedia.
- Berikan peringatan bahwa data browser dapat hilang jika data situs dibersihkan, profil browser rusak, atau perangkat bermasalah.
- Sediakan backup JSON yang mudah ditemukan.
- Jangan menyimpan password plaintext.
- Gunakan Web Crypto dengan derivasi password yang layak dan salt unik untuk autentikasi lokal.
- Autentikasi lokal adalah kontrol akses aplikasi, bukan batas keamanan yang tahan terhadap pengguna dengan akses penuh ke perangkat/browser.
- Terapkan kebijakan sesi dan keluar sesuai Bagian 7.7.

#### Retensi data Offline

Pada 1 Januari 2027 pemilik menetapkan kebijakan untuk seluruh data Offline sesuai butir 9 di Bagian 15.

- Simpan semua data tanpa batas waktu. Aplikasi tidak menghapus data secara otomatis dan tidak menyediakan fitur reset pada Tahap 3.3.
- Jika pengguna atau data master tidak lagi digunakan, nonaktifkan sambil mempertahankan riwayatnya.
- Batalkan transaksi hanya dengan status `void` dan alasan. Pertahankan transaksi, seluruh rincian dan jejak audit. Aturan ini berlaku saat fitur operasional masing-masing dibuat.
- Kebijakan ini mengatur tindakan aplikasi. Data lokal masih dapat hilang jika pengguna menghapus data situs, perangkat rusak, atau browser membebaskan ruang penyimpanan. Izin penyimpanan persisten tidak menggantikan cadangan JSON yang direncanakan pada Tahap 6.

### 7.5 Peran dan master izin

Pemilik menetapkan tiga nama peran yang sama untuk Offline dan Online pada 31 Desember 2026.

- Superadmin
- Admin
- Staf/Panitia Amil

Staf/Panitia Amil merupakan satu peran. Semua akun Offline yang aktif dapat masuk dan keluar sejak Tahap 3.5. Pada 1 Januari 2027 pemilik menyetujui pembagian awal berikut untuk Tahap 3.6. Ketentuan ini hanya berlaku pada instalasi Offline setempat. Keputusan otorisasi Online mengikuti Bagian 7.3 dan 15.

| Tindakan | Superadmin | Admin | Staf/Panitia Amil | Tahap fitur |
|---|---|---|---|---|
| Mencatat penerimaan | Ya | Ya | Ya | 4 |
| Mencatat penyaluran | Ya | Ya | Ya | 4 |
| Membatalkan transaksi dengan alasan | Ya | Ya | Tidak | 4 |
| Melihat laporan | Ya | Ya | Tidak | 5 |
| Mengekspor data | Ya | Ya | Tidak | 6 |
| Mengelola pengguna, peran akun dan status aktif | Ya | Tidak | Tidak | 3.6 |
| Mengubah identitas organisasi | Ya | Tidak | Tidak | 3.6 |
| Mengatur master izin | Ya | Tidak | Tidak | 3.6 |
| Mengaktifkan atau menonaktifkan kategori | Ya | Tidak | Tidak | 4.1 |
| Memulihkan cadangan (restore) | Ya | Tidak | Tidak | 6 |
| Menggabungkan data (merge) | Ya | Tidak | Tidak | 6 |

**Pengaturan per peran.** Hanya Superadmin dapat mengubah lima baris pertama untuk Admin dan Staf/Panitia Amil. Setiap perubahan berlaku untuk semua akun dengan peran yang dipilih di instalasi itu. Tidak ada pengecualian per pengguna. Izin Superadmin terkunci. Hak pengelolaan, restore dan merge tidak dapat diberikan kepada peran lain. Menonaktifkan semua izin operasional suatu peran tidak mencabut hak login akun aktif.

**Kategori Offline.** Izin `categories.manage` terkunci untuk Superadmin. Pengaturan ini tidak masuk ke matriks lima izin operasional. Saat menyimpan, gunakan `requirePermission` di dalam transaksi tulis yang sama dengan perubahan kategori dan audit.

**Pengguna lokal.** Superadmin dapat menambah akun aktif dengan salah satu dari tiga peran, memperbarui nama, mengganti peran serta menonaktifkan atau mengaktifkan kembali akun. Formulir baru memilih Staf/Panitia Amil sebagai nilai awal. Gunakan aturan username dan kata sandi Bagian 7.6. Akun nonaktif mempertahankan riwayat, kredensial dan username. Jangan hapus akun atau membuka ulang pendaftaran. Pada 3.6, username tetap setelah dibuat dan tidak tersedia penggantian kata sandi. Sebagai pengaman, Superadmin dapat mengganti nama sendiri tetapi tidak dapat menurunkan peran atau menonaktifkan akun sendiri. Operasi terhadap Superadmin lain harus tetap menyisakan pelaku yang aktif.

**Identitas organisasi.** Nama masjid atau lembaga dan alamat tetap wajib. Telepon atau WhatsApp tetap opsional. Pertahankan UUID, pembuat, dan waktu pendaftaran ketika menyimpan perubahan. Laporan dan bukti cetak menggunakan identitas tersebut pada Tahap 5.

**Pemeriksaan hak akses.** Gunakan `requirePermission` di dalam transaksi yang menjalankan tindakan. Periksa ulang sesi tab, instalasi, organisasi, akun aktif, kredensial lokal, peran dan revisi akses. Baca izin terbaru untuk tindakan yang diminta. Tolak tindakan yang tidak terdaftar atau matriks yang tidak valid. Saat mengembangkan Tahap 4–6, hubungkan masing-masing tindakan ke pemeriksaan ini. Izin yang disimpan tidak menjalankan fitur yang belum dibuat.

**Rencana reset Offline.** Pada 1 Januari 2027 pemilik menetapkan bahwa hanya **Superadmin** yang boleh menjalankan reset di aplikasi Offline. Admin dan Staf/Panitia Amil tidak boleh menjalankannya, termasuk melalui pengaturan master izin. Saat fitur dibuat, periksa peran ketika menjalankan tindakan dan sembunyikan menu dari peran lain. Batas ini berlaku di dalam aplikasi. Penghapusan data situs melalui pengaturan browser berada di luar kendali aplikasi.

Fitur ini belum tersedia pada Tahap 3.6. Jadwal dan cakupan reset masih terbuka. Hak menjalankan reset tidak memberi izin menghapus transaksi, rincian atau jejak audit. Kebijakan retensi di Bagian 7.4 dan aturan satu kali pendaftaran di Bagian 7.6 tetap berlaku sampai ada keputusan lebih lanjut.

### 7.6 Registrasi pertama Offline

Pada 1 Januari 2027 pemilik menetapkan satu organisasi dan satu kali pendaftaran per instalasi Offline. Instalasi mengikuti data situs pada profil browser dan origin yang sama. Perangkat fisik yang sama bisa memiliki beberapa profil dengan penyimpanan terpisah. Buka lewat ikon PWA sebelum mendaftar bila aplikasi sudah dipasang. Tidak ada sinkronisasi, pendaftaran Online, penambahan pengguna lain atau reset di alur ini.

| Isian | Keputusan pemilik |
|---|---|
| Nama masjid atau lembaga dan alamat | Keduanya wajib. Gunakan untuk identitas pada laporan dan bukti cetak Tahap 5. |
| Telepon atau WhatsApp organisasi | Opsional. Tampilkan di laporan dan bukti cetak bila terisi. |
| Nama lengkap dan username | Wajib untuk akun pertama. Aplikasi menetapkan peran **Superadmin** tanpa pemilih peran. Hak akses tetap mengikuti keputusan terpisah pada Bagian 7.5. |
| Kata sandi dan konfirmasi | Minimal 6 karakter, wajib memuat huruf besar, huruf kecil dan angka. Karakter khusus seperti `#` dan `!` diperbolehkan. Konfirmasi harus sama persis. |

**Pilihan teknis.** Pangkas spasi tepi pada identitas dan username. Username tidak mengandung spasi. Simpan ejaan untuk tampilan dan kunci pencarian huruf kecil agar perbedaan kapitalisasi tidak membuat akun ganda. Nomor telepon disimpan sebagai teks agar angka nol di depan tetap ada. Pemeriksaan format tidak memverifikasi kepemilikan nomor. Jangan pangkas kata sandi. Hitung panjang berdasarkan titik kode Unicode.

**Kredensial lokal.** Gunakan Web Crypto dengan PBKDF2-HMAC-SHA-256, 600.000 iterasi, salt acak 16 byte per akun dan hasil derivasi 32 byte. Simpan parameter, salt dan hasil derivasi di `local_credentials`. Jangan simpan kata sandi atau konfirmasinya, dan jangan sertakan kredensial dalam audit, URL, cadangan atau ekspor. Lakukan derivasi sebelum membuka transaksi tulis. Lihat [panduan penyimpanan kata sandi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2) dan [parameter Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/Pbkdf2Params).

**Risiko yang perlu ditinjau sebelum rilis.** Minimum 6 karakter mengikuti pilihan pemilik. Formulir menyarankan kata sandi lebih panjang. [NIST SP 800-63B bagian 3.1.1.2](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver) merekomendasikan batas yang lebih tinggi untuk kata sandi sebagai faktor tunggal. Akses penuh ke perangkat tetap berada di luar perlindungan login lokal. Uji waktu derivasi di perangkat sasaran sebelum rilis.

### 7.7 Login dan sesi Offline

**Keputusan pemilik pada 1 Januari 2027.** Superadmin, Admin dan Staf/Panitia Amil boleh masuk dan keluar selama akun aktif. Aplikasi tidak mengakhiri sesi karena lama tidak digunakan. Pengguna harus masuk kembali setelah memilih **Keluar**, memuat ulang halaman atau menutup aplikasi. Berpindah aplikasi dengan halaman tetap terbuka tidak mengakhiri sesi.

**Penerapan pada Tahap 3.5**

- **Akses awal.** Halaman `/` menampilkan formulir masuk hanya setelah aplikasi siap dan pendaftaran sudah lengkap. Identitas pribadi serta organisasi tetap tersembunyi sampai login berhasil. Membuka `/daftar` setelah registrasi mengembalikan pengguna ke `/`. Formulir login Online di domain landing tetap terpisah.
- **Pemeriksaan akun.** Gunakan normalisasi username dan format kredensial yang sama dengan Bagian 7.6. Pertahankan kata sandi persis seperti diketik. Periksa akun aktif, nama peran, format serta ukuran kredensial. Tampilkan pesan penolakan yang sama untuk akun tidak dikenal, nonaktif dan kata sandi yang salah. Jangan menampilkan daftar akun di formulir masuk.
- **Integritas.** Lakukan derivasi di luar transaksi Dexie. Periksa kembali UUID instalasi, organisasi, pengguna, status aktif dan kredensial dalam transaksi tulis bersama audit. Jika data tidak konsisten atau pencatatan login gagal, jangan buka sesi. Hanya pemeriksaan awal aplikasi boleh membuat atau memigrasikan database. Pertahankan skema Dexie versi 3, sepuluh tabel dan seluruh data lama.
- **Sesi.** Pinia menyimpan UUID instalasi, organisasi dan pengguna, nama organisasi, nama lengkap dan peran dalam memori tab. Jangan menulis sesi ke IndexedDB, Web Storage, URL, cache atau cadangan. Tab baru memerlukan login sendiri. Saat halaman ditinggalkan, kosongkan sesi dan batalkan hasil login yang masih tertunda agar tombol Kembali tidak memulihkan akses.
- **Audit.** Catat `session.login` untuk login berhasil dan `session.logout` saat pengguna memilih **Keluar**. Catat `session.login_failed` untuk upaya yang ditolak setelah isian valid, dengan `actor_id` bernilai `null` karena identitas belum terbukti. Setiap catatan berisi UUID peristiwa, jenis tindakan, pelaku, UUID organisasi dan waktu. Jangan mencatat isian login, salt, hasil derivasi atau isi sesi. Kesalahan validasi kolom tidak menulis audit.
- **Keluar.** Kosongkan sesi tab terlebih dahulu. Jika penyimpanan audit gagal, beri peringatan dan tetap tampilkan formulir masuk. Muat ulang atau tutup halaman mengakhiri sesi tanpa mencatat tindakan keluar manual.

Pada perangkat bersama, keluar dari seluruh tab yang digunakan sebelum perangkat berpindah tangan. Jangan menyimpan kata sandi di browser bersama. Login ini hanya membatasi akses melalui aplikasi. Pengaturan pengguna dan izin mengikuti Bagian 7.5. Reset tetap di luar cakupan.

**Perubahan akses sejak Tahap 3.6.** Objek sesi hanya berlaku di tab yang berhasil login. Perubahan peran atau status akun membatalkan sesi lama pengguna itu, termasuk bila aksesnya dikembalikan kemudian. Pengguna harus login lagi. Perubahan izin dalam peran yang sama berlaku tanpa login ulang. Tab lain menerima pemberitahuan lokal tanpa identitas atau rincian izin melalui `BroadcastChannel` bila tersedia. Aplikasi memeriksa kembali profil saat tab mendapat fokus atau terlihat. Pemeriksaan saat menjalankan tindakan tetap wajib meskipun pemberitahuan tidak diterima.

### 7.8 Dashboard Offline pada Tahap 3.7

- **Masuk.** Gunakan halaman `/` yang sama. Setelah login, tunggu hasil pemeriksaan profil dan izin sebelum menampilkan identitas, tombol dan ringkasan. Jika pemeriksaan gagal, kosongkan sesi dan tampilkan pesan pada formulir login. Jangan menaruh identitas atau sesi di URL. Kebijakan sesi pada Bagian 7.7 tetap berlaku.
- **Identitas dan akses.** Tampilkan nama petugas, nama organisasi, peran dan status sesi. Superadmin membuka **Pengaturan**. Admin dan Staf/Panitia Amil membuka **Izin saya**. Setiap petugas dapat memilih **Keluar**. Perubahan nama atau izin memperbarui dashboard. Perubahan peran atau status akun mengakhiri sesi lama.
- **Pratinjau pencatatan.** Kartu **Penerimaan** mengikuti `receipt.create` dan **Penyaluran** mengikuti `distribution.create`. Tanpa kedua izin, tampilkan penjelasan dan arahkan petugas ke Superadmin. Kartu tidak membuka formulir, membaca transaksi, menghitung saldo atau menampilkan angka contoh. Aturan tampilan kartu tidak memberikan hak melihat laporan. Pemeriksaan setiap tindakan tetap mengikuti Bagian 7.5 ketika fiturnya dibuat.
- **Kesiapan perangkat.** Bedakan indikator jaringan browser dari status kesiapan aplikasi. PWA yang telah memeriksa cache dan database dapat menampilkan **Tanpa jaringan** bersamaan dengan **Siap digunakan tanpa internet**. Pertahankan petunjuk risiko penyimpanan lokal dan ingatkan bahwa muat ulang mengakhiri sesi.

## 8. Model Data Konseptual

Tabel/collection utama:

| Nama | Tujuan |
|---|---|
| `users` | Profil pengguna aplikasi |
| `local_credentials` | Khusus Offline sejak Tahap 3.4. Kredensial terpisah per pengguna dan dikecualikan dari backup. |
| `parties` | Master pihak yang dapat berperan sebagai pemberi atau penerima |
| `categories` | Kategori ZISWAF |
| `transactions` | Header transaksi penerimaan/penyaluran |
| `transaction_items` | Rincian aset transaksi |
| `recipient_groups` | Master kelompok penerima |
| `settings` | Pengaturan aplikasi/tenant |
| `audit_logs` | Jejak aktivitas penting |
| `app_meta` | Metadata aplikasi, versi schema, dan instalasi |

Gunakan UUID sebagai identifier lintas perangkat dan lintas edisi.

### 8.1 `transactions`

Field konseptual yang disarankan:
- `id` UUID
- `tenant_id` untuk Online; tidak menjadi otoritas tenant pada Offline
- `direction`: `receipt` atau `distribution`
- `category_id`
- `party_id` nullable sesuai konteks
- `party_name_snapshot`
- `recipient_mode` bila relevan: `individual` atau `group`
- `recipient_group_id` nullable
- `recipient_group_name_snapshot`
- `covered_person_count` nullable, khusus konteks zakat fitrah
- `transaction_date`
- `status`: `active` atau `void`
- `notes`
- `created_by`
- `created_at`
- `updated_at`
- `voided_at` dan `void_reason` bila dibatalkan

Jangan menganggap semua field wajib untuk setiap arah transaksi. Definisikan validasi per jenis transaksi.

### 8.2 `transaction_items`

Field konseptual:
- `id` UUID
- `transaction_id`
- `asset_type`: `money`, `goods`, atau `food`
- `item_name` nullable untuk aset uang
- `quantity` nullable
- `unit` nullable
- `amount` nullable
- `unit_price` nullable bila relevan
- `notes`

Contoh:
- Zakat fitrah uang: `asset_type=money`, `amount=...`.
- Zakat fitrah beras: `asset_type=goods`, `item_name=beras`, `quantity=...`, `unit=kg`.
- Wakaf: `asset_type=goods`.
- Fidyah makanan: `asset_type=food`.
- Zakat mal/infak/sedekah: `asset_type=money`.

### 8.3 Parties

`parties` merupakan master data pihak. Peran pemberi atau penerima ditentukan oleh transaksi, bukan harus dipisah menjadi dua tabel yang selalu eksklusif. Validasi penggunaan pihak harus dilakukan pada service layer.

### 8.4 Perbedaan Offline dan Online

Offline dapat menggunakan skema lokal yang setara secara konseptual, tetapi tidak perlu menyimpan field tenant sebagai otoritas keamanan. Online harus menambahkan tenant scoping dan constraint yang sesuai.

### 8.5 Database Offline pada Tahap 3.3

Gunakan Dexie 4.4.7 di `adapters/offline/database/` untuk membuka IndexedDB `exposia-ziswaf-offline` pada origin Offline. Saat pertama dibuka, aplikasi hanya menulis satu baris `app_meta` berisi UUID `installation_id` sebagai kunci dan `schema_version`. UUID tetap sama saat aplikasi dibuka kembali dari profil dan origin yang sama selama data situs masih ada. Delapan tabel lain pada Tahap 3.3 memakai kunci `id` tanpa penomoran otomatis. Tidak ada akun, identitas organisasi, transaksi contoh atau kredensial bawaan.

- **Versi 1** adalah skema dasar internal untuk menguji migrasi. Tahap 3.2 belum membuat database. Instalasi baru langsung menggunakan versi terbaru.
- **Versi 2** menambahkan indeks tanggal, kategori, pihak, kelompok penerima, pasangan arah dan tanggal, serta pasangan status dan tanggal pada `transactions`. Tabel `transaction_items` memiliki indeks `transaction_id` dan `asset_type`. Migrasi dari versi 1 memvalidasi identitas instalasi dan memperbarui versi metadata dalam transaksi yang sama dengan perubahan indeks.
- **Pembaruan berikutnya** harus menambahkan versi Dexie, mempertahankan jalur migrasi terdahulu dan memperbarui pemeriksaan versi yang diizinkan. Uji instalasi baru, migrasi dengan data lama dan kegagalan di tengah migrasi. Nomor native IndexedDB pada Tahap 3.3 adalah 20 untuk Dexie versi 2. Versi format cadangan JSON akan ditetapkan tersendiri.
- **Pemulihan** dilakukan tanpa reset. Jika pembaruan tertahan, tutup tab ZISWAF lain. Jika izin diblokir, periksa izin penyimpanan serta ruang kosong dan muat ulang. Jika database lebih baru, gunakan versi aplikasi yang sesuai. Aplikasi tidak membuat identitas pengganti saat metadata database yang ada hilang atau tidak valid.

### 8.6 Database Offline pada Tahap 3.4

Dexie versi 3 memakai nomor native IndexedDB 30. Migrasi menambahkan indeks unik `users.username_key` dan `settings.key` serta tabel `local_credentials` dengan kunci UUID `user_id`. Validasi metadata sebelum memperbarui `schema_version`. Pertahankan UUID instalasi, semua data lama dan jalur migrasi 1 → 2 → 3. Instalasi baru memiliki 10 tabel dan hanya satu baris `app_meta` sebelum didaftarkan.

1. Saat membuka aplikasi, periksa metadata, organisasi, akun pembuat dan keberadaan kredensial. Jika sudah terdaftar, jangan buka pendaftaran lagi, termasuk jika akun dinonaktifkan. Bila ada data lama tanpa organisasi atau referensi akun pertama tidak lengkap, kunci pendaftaran. Jangan menimpa data atau melakukan reset.
2. Setelah isian valid dan derivasi selesai, periksa lagi UUID dan status instalasi dalam satu transaksi tulis Dexie. Hanya instalasi kosong dengan UUID yang sama boleh dilanjutkan. Pembukaan dua tab tidak boleh menghasilkan dua pendaftaran.
3. Tambahkan satu organisasi di `settings` dengan `key` bernilai `organization`, satu Superadmin aktif di `users`, satu baris `local_credentials` dan satu peristiwa `installation.registered` di `audit_logs`. Audit memuat UUID peristiwa, pelaku dan organisasi serta waktu. Jika salah satu penulisan gagal, batalkan semuanya.

### 8.7 Pengaturan Offline pada Tahap 3.6

Dexie tetap pada versi 3 dengan sepuluh tabel. Kunci, indeks dan tabel tidak berubah. Data lama dapat dibaca tanpa membuat ulang organisasi atau kredensial.

- **Pengguna.** Gunakan indeks unik `users.username_key` termasuk untuk akun nonaktif. Derivasi kata sandi berlangsung di luar transaksi. Periksa lagi pelaku ketika menyimpan pengguna, kredensial terpisah dan audit secara atomik.
- **Izin.** Sebelum penyimpanan pertama, gunakan matriks awal Bagian 7.5 tanpa menulis ke database. Simpan satu baris `settings` dengan `key` bernilai `role_permissions`, UUID, matriks lengkap dua peran × lima nilai boolean, revisi dan waktu pembaruan. Tolak baris rusak, kolom yang tidak dikenal atau izin yang kurang.
- **Benturan perubahan.** Gunakan UUID peristiwa audit sebagai `revision` untuk perubahan akun, identitas dan matriks. Rekaman awal tanpa revisi diterima. Tolak penyimpanan dari formulir yang versinya tertinggal dan tawarkan **Muat data terbaru**. Perubahan peran atau status juga memperbarui `users.access_revision`. Cocokkan nilai tersebut dengan revisi saat login.
- **Audit.** Simpan `user.created`, `user.updated`, `organization.updated` atau `permissions.updated` dalam transaksi yang sama dengan perubahan. Rekam UUID pelaku, organisasi, objek sasaran dan waktu. Catat perubahan peran, status atau matriks sebelum dan sesudah, serta penanda perubahan nama atau daftar kolom organisasi yang berubah. Jangan sertakan kredensial, isian pribadi atau data sesi. Jika audit gagal, batalkan seluruh perubahan.

### 8.8 Master kategori Offline pada Tahap 4.1

Gunakan katalog bersama di `packages/domain/categories.ts`. Setiap kategori memiliki UUID tetap lintas instalasi, nama dan pilihan aset. Beras untuk zakat fitrah menggunakan `goods` dengan nama barang `beras`. Wakaf menerima barang yang memiliki nama. Fidyah menerima uang atau paket makanan. Pemeriksaan ini mencakup kecocokan kategori dan aset. Validasi jumlah, satuan, nominal dan pihak dilengkapi pada tahap transaksi.

- **Dexie tetap versi 3 dengan sepuluh tabel.** Tidak ada perubahan kunci atau indeks. Selama tabel `categories` kosong, baca enam kategori aktif dari katalog tanpa menuliskan data baru. Cara ini berlaku untuk instalasi baru dan pengguna versi 3.7. Pendaftaran awal tetap memerlukan instalasi kosong.
- **Formulir mengirim satu nilai boolean untuk tiap UUID** beserta revisi terakhir atau `null` untuk kondisi awal. Validasi di formulir dan saat menyimpan. Tolak kategori yang hilang, asing atau nilai yang salah. Simpan seluruh pilihan sebagai satu kesatuan. Setiap baris `categories` memuat `id`, `is_active`, `revision` dan `updated_at`. Enam baris memakai revisi dan waktu yang sama.
- **Setiap penyimpanan yang mengubah status membuat satu peristiwa `categories.updated`.** UUID peristiwa menjadi revisi. Catat pelaku, organisasi, waktu dan daftar `changes` dengan UUID sasaran serta status sebelum dan sesudah untuk kategori yang berubah saja. Jika audit gagal, batalkan seluruh penulisan. Penyimpanan tanpa perubahan tidak menghasilkan audit baru.
- **Tolak revisi lama** dan tawarkan **Muat data terbaru**. Jika tabel sudah berisi data, pastikan ada tepat enam UUID yang dikenali dengan status valid dan satu revisi. Jika pemeriksaan gagal, tampilkan peringatan, blokir penyimpanan kategori dan biarkan pengaturan lain dapat dibuka. Jangan menimpa data bermasalah dengan nilai awal.

## 9. Export dan Import JSON

### 9.1 Format file

File backup minimal memiliki:
- `format`: identifier format EXPOSIA ZISWAF.
- `schema_version`.
- `app_version`.
- `exported_at`.
- `source_edition`: offline/online.
- `source_installation_id` atau metadata sumber non-rahasia.
- `data`: collection yang diekspor.
- `integrity` metadata/checksum bila implementasi mendukungnya.

Jangan memasukkan password, token sesi, secret, atau kredensial ke dalam file backup.

### 9.2 Restore

- Validasi format dan schema version.
- Tampilkan ringkasan isi file sebelum restore.
- Buat backup kondisi data tujuan sebelum penggantian.
- Jalankan restore secara atomik sejauh kemampuan storage memungkinkan.
- Jika restore gagal, jangan meninggalkan database dalam kondisi setengah tertimpa.
- Tampilkan hasil dan error yang dapat ditindaklanjuti.

### 9.3 Merge

- Cocokkan record berdasarkan UUID.
- Record baru dapat ditambahkan.
- Record yang identik dapat dilewati.
- Jika UUID sama tetapi konten berbeda, buat konflik untuk ditinjau.
- Jangan diam-diam menimpa data tujuan.
- Gunakan `updated_at` sebagai informasi pembanding, bukan satu-satunya dasar untuk menyelesaikan konflik.
- Audit hasil merge.
- Pada Online, semua record hasil import harus dibuat dalam tenant yang sedang diotorisasi oleh server.

### 9.4 Batasan migrasi

Tidak ada auto-sync atau background sync. Pengguna bertanggung jawab memindahkan file backup secara manual. Import bukan mekanisme untuk menggabungkan dua perangkat secara real-time.

## 10. Laporan dan Output

Laporan minimal:
- Ringkasan penerimaan per periode.
- Ringkasan penyaluran per periode.
- Rincian berdasarkan kategori.
- Rincian berdasarkan jenis aset.
- Daftar pemberi/muzakki.
- Daftar penerima/mustahik atau kelompok penerima.
- Riwayat transaksi dan status.
- Audit/pembatalan transaksi.

Aturan pelaporan:
- Uang dilaporkan dalam rupiah bulat sesuai Bagian 6.1.
- Beras dilaporkan dalam berat/satuan.
- Barang dilaporkan dalam kuantitas dan satuan.
- Makanan dilaporkan dalam paket/kuantitas dan satuan.
- Jangan menggabungkan total aset berbeda menjadi satu angka tanpa pemisahan yang eksplisit.
- Laporan harus dapat difilter berdasarkan tanggal, kategori, arah transaksi, dan status.

Cetak menggunakan layout print yang bersih dan tidak bergantung pada screenshot halaman.

## 11. Keamanan dan Privasi

### Offline
- Data lokal berada dalam origin Offline.
- Sediakan peringatan risiko kehilangan data browser/perangkat.
- Dorong backup berkala.
- Password tidak disimpan plaintext.
- Jangan menganggap role frontend sebagai keamanan terhadap pemilik perangkat.

### Online
- Gunakan HTTPS.
- Gunakan autentikasi server yang aman.
- Pertimbangkan cookie `HttpOnly`, `Secure`, dan `SameSite` untuk sesi browser.
- Jangan menyimpan token sensitif secara sembarangan di localStorage.
- Validasi input di server.
- Terapkan otorisasi tenant dan role pada setiap endpoint.
- Audit operasi penting.
- Minimalkan data pribadi yang dikumpulkan.
- Lindungi proses import dari file rusak, terlalu besar, atau berisi data tenant yang tidak sah.

## 12. Struktur Repository yang Disarankan

Pada 2 Januari 2027 pemilik memutuskan untuk mempertahankan [repositori publik](https://github.com/hand24guns/exposia-ziswaf) agar orang lain dapat berkolaborasi. Gunakan data contoh untuk pengujian. Jangan sertakan kredensial, token, cadangan atau data pengguna asli dalam kode, laporan masalah maupun pull request.

Lokasi dokumen acuan di repositori publik `hand24guns/exposia-ziswaf` adalah `docs/PRODUCT-ARCHITECTURE.md`. Perbarui dokumen yang sama saat ada keputusan baru. Selama salinan kerja disimpan di luar Git, pastikan isinya sama dengan versi yang dikirim ke repositori.

Struktur awal yang disarankan (boleh disesuaikan jika implementasi memberi alasan kuat):

```text
exposia-ziswaf/
├── apps/
│   ├── landing/
│   ├── offline/
│   └── online/
├── packages/
│   ├── domain/
│   ├── application/
│   ├── shared-ui/
│   ├── validation/
│   └── data-contracts/
├── adapters/
│   ├── offline/
│   │   ├── database/
│   │   ├── repositories/
│   │   └── auth/
│   └── online/
│       ├── api/
│       ├── repositories/
│       └── auth/
├── worker/
│   ├── api/
│   ├── middleware/
│   └── index.ts
├── docs/
│   └── PRODUCT-ARCHITECTURE.md
├── package.json
└── README.md
```

Monorepo tooling dapat dipilih berdasarkan kebutuhan. Jangan menambah kompleksitas workspace sebelum ada manfaat nyata. Struktur ini adalah batas tanggung jawab konseptual, bukan kewajiban untuk membuat setiap folder sejak hari pertama.

## 13. Tahapan Pengembangan

Kerjakan bertahap. Jangan membuat seluruh fitur sekaligus sebelum fondasi dan aturan bisnis teruji.

### Tahap 0 — Prasyarat pengembangan

Phase 0 memastikan lingkungan kerja siap untuk Tahap 1. Pemeriksaan dilakukan sebelum membuat struktur aplikasi, memasang dependensi proyek, atau melakukan deployment.

**Hasil enam pemeriksaan**

| Area | Yang diperiksa | Status | Bukti dan tindak lanjut |
|---|---|---|---|
| Lingkungan kerja | Tempat pengembangan dan cara berpindah perangkat | Siap | Pemilik memilih Full Cloud. Workspace Debian 13 (x86_64) dapat dibaca dan ditulis. Pengembangan lokal opsional. Lanjutkan pekerjaan dari revisi terbaru di GitHub. |
| Git dan repository | Versi Git, cabang, perubahan lokal dan tujuan push | Siap | Git 2.56.1. Repositori privat `hand24guns/exposia-ziswaf` menggunakan `main`. Akses baca dan tulis melalui GitHub Web teruji. Isi dokumen v1.3 pada [commit fe12845](https://github.com/hand24guns/exposia-ziswaf/commit/fe12845640f09b016a138a10e19b9e97f50a54e3) cocok dengan salinan kerja saat diperiksa. |
| Node.js dan paket | Runtime, npm, akses registry dan kompatibilitas awal | Siap | Node.js 24.24.0 LTS dan npm 11.21.3. `npm ping` berhasil. Metadata 20 paket terbaca dan 26 pemeriksaan versi lulus. Arsip Vue, Vite, TypeScript dan vite-plugin-pwa merespons HTTP 200. Peringatan `http-proxy` tidak menghalangi akses. |
| Pengujian | Tiga origin, isolasi data dan penggunaan tanpa jaringan | Siap | Playwright 1.62.1 dan Chromium 158 sementara menjalankan halaman uji pada port 4173, 4174 dan 4175 di desktop serta emulasi HP. IndexedDB, cache dan Service Worker terisolasi. Halaman Offline terbuka di tab baru dan data uji bertahan setelah dimuat ulang tanpa jaringan. |
| Cloudflare | Kebutuhan akses Workers, Static Assets, D1 dan domain | Siap | Pemetaan akses dan opsi integrasi GitHub tercatat di Bagian 3.5. Verifikasi hak D1 saat akses jarak jauh diperlukan pada Tahap 7. Periksa izin deployment, zona dan HTTPS pada Tahap 8. |
| Keputusan terbuka | Dampak setiap keputusan terhadap fondasi dan waktu konfirmasi | Siap | Saat Tahap 0 ditutup, kesembilan pertanyaan sudah dipetakan dan belum dijawab. Lihat Bagian 15 untuk status terkini. Struktur proyek dan tiga target build dapat disiapkan tanpa mengunci kebijakan tersebut. |

Perbarui status setiap baris saat pemeriksaan berlangsung. Gunakan `Siap`, `Terhambat`, `Belum diperiksa`, atau `Ditunda`. Untuk hal yang ditunda, catat alasan dan tahap saat keputusan diperlukan. Sertakan bukti singkat tanpa kredensial atau token.

**Syarat masuk Tahap 1**

Verifikasi semua prasyarat yang diperlukan untuk membangun fondasi. Jika masih ada kendala yang menghalangi Tahap 1, laporkan dampak dan langkah penyelesaiannya. Setelah prasyarat terpenuhi, sampaikan hasil Phase 0 dan tunggu persetujuan pemilik proyek sebelum memulai Tahap 1.

**Kesimpulan pemeriksaan**

Keenam pemeriksaan selesai. Tidak ada kendala yang menghalangi dimulainya fondasi setelah pemilik memberi persetujuan. Pekerjaan di repositori pada Tahap 0 hanya mencakup dokumen arsitektur.

- **Riwayat Git.** Gunakan `main` di GitHub sebagai acuan. Salinan lokal dibuat terpisah sehingga ID commit berbeda. Konektor GitHub belum dapat membaca repositori privat dan Git di terminal belum terautentikasi. Saat akses Git langsung tersedia, ambil riwayat dari GitHub sebelum mengirim perubahan. Jangan menimpa riwayat remote dengan salinan lokal.
- **Batas pengujian.** Server dan browser uji berjalan dalam satu sesi. Browser cloud terpisah tidak dapat menjangkau server lokal. Pengujian memakai halaman sementara, termasuk `/register` pada port 4175. Alur `/login` dan **Daftar** di Bagian 3.1, instalasi PWA dan penggunaan pada perangkat fisik masih perlu diuji setelah implementasi.
- **Batas penutupan.** Pemasangan dependensi proyek, penguncian versi, pemeriksaan tipe, pengujian kode dan build aplikasi belum dilakukan. Kriteria penerimaan di Bagian 16 tetap berlaku. Belum ada deployment atau perubahan DNS.

### Tahap 1: Repository dan fondasi
- Siapkan monorepo atau struktur repository yang disepakati.
- Siapkan TypeScript, Vue, Vite, Bootstrap.
- Siapkan build target landing, Offline, dan Online.
- Siapkan linting, formatting, typecheck, dan test.
- Siapkan domain types dan validation schema.
- Pastikan tiga deployment target dapat dibuild secara terpisah.
- Siapkan tata letak yang mengutamakan desktop dan dapat menyesuaikan diri dengan tablet serta HP sesuai Bagian 2.1.

**Hasil Tahap 1 pada 31 Desember 2026**

Pekerjaan dimulai dari isi `main` pada [commit a44bbad](https://github.com/hand24guns/exposia-ziswaf/commit/a44bbad841f6753d9893bcceee4cf2863f4d4706). Pemilik menyetujui dimulainya Tahap 1 serta menetapkan ketentuan pada Bagian 6.1 dan 7.5.

| Pemeriksaan | Hasil |
|---|---|
| Struktur dan versi | Satu proyek npm privat dengan satu `package-lock.json`. Tiga aplikasi memiliki entry point dan cache Vite terpisah. Versi yang diuji meliputi Node.js 24.24.0, npm 11.21.3, Vue 3.5.48, Vite 8.4.6 dan Bootstrap 5.3.9. TypeScript 6.0.3 sesuai rentang dukungan `typescript-eslint` 8.79.0. |
| Pemasangan bersih | `npm ci --strict-peer-deps` dan `npm ls --all` berhasil pada salinan bersih. Perintah lengkap tersedia di README. |
| Kualitas kode | `npm run check` lulus, mencakup Prettier, ESLint, pemeriksaan tipe TypeScript dan Vue, uji unit, serta ketiga build. |
| Domain dan validasi | 25 uji Vitest lulus di Node. Cakupan meliputi UUID, arah dan status transaksi, jenis aset, penerima individu atau kelompok, rupiah bulat dan tiga nama peran. |
| Target build | Setiap perintah build menghasilkan direktori mandiri di `apps/landing/dist/`, `apps/offline/dist/`, atau `apps/online/dist/`. Setiap aplikasi memiliki router dan instans Pinia sendiri. |
| Tampilan dan akses | 9 uji Playwright lulus di Chromium 158 untuk tiga origin lokal pada desktop 1440 × 900, tablet 768 × 1024 dan HP 360 × 800. Uji memeriksa identitas target, asal permintaan, fokus keyboard, muat ulang, serta lebar halaman. Pemeriksaan tambahan mencakup layar selebar 320 piksel. |

**Batas hasil.** Ketiga halaman di `/` adalah pratinjau kerangka responsif. Pengujian dilakukan dengan emulasi di workspace. Alur pengguna, formulir, tabel, instalasi PWA, penyimpanan operasional, autentikasi dan API mengikuti tahapan masing-masing. Belum ada pengujian perangkat fisik, deployment atau perubahan DNS. Kriteria lintas tahap di Bagian 16 tetap berlaku. Pemilik kemudian menyetujui dimulainya Tahap 2.

### Tahap 2: Landing page
- Informasi produk dan fitur.
- Arahkan **Gunakan Offline** ke PWA dan **Gunakan Online** ke `/login` pada domain landing page.
- Siapkan tampilan form login beserta tautan **Daftar**. Uji ketiga tujuan navigasi dengan konfigurasi lokal pada Bagian 3.1.
- Panduan instalasi PWA.
- Uji tampilan utama di desktop, kemudian periksa navigasi dan kedua tombol pada tablet dan HP.

**Hasil Tahap 2 pada 31 Desember 2026**

Pekerjaan di cabang `phase-2-landing` melanjutkan `phase-1-fondasi` dari [commit 6d36377](https://github.com/hand24guns/exposia-ziswaf/commit/6d36377dc2553cf97dac7437d6f25056de351bfa). Saat pengujian lokal selesai, `main` masih memuat Tahap 0. Pemilik kemudian menyetujui unggahan seluruh perubahan ke repositori privat dan penggabungannya ke `main`. Gunakan riwayat GitHub sebagai acuan. Patch versi 1.6 adalah cadangan sebelum penggabungan dan tidak perlu diterapkan ulang pada cabang yang telah memuat Tahap 2.

| Area | Hasil dan batas pemeriksaan |
|---|---|
| Beranda | Menjelaskan pencatatan, penyaluran, laporan dan riwayat. Perbandingan edisi menerangkan penyimpanan lokal, akses dari beberapa perangkat serta pemindahan data manual. Harga, paket dan kuota belum ditampilkan. |
| Navigasi | Ketiga tujuan lokal pada Bagian 3.1 lulus uji. **Gunakan Offline** membuka kerangka Offline. **Gunakan Online** dan **Masuk** di header membuka `/login` pada landing. **Daftar** di dalam form membuka halaman penanda `/register` pada Online. |
| Pratinjau login | Akses langsung dan muat ulang `/login` berhasil. Label sementara **ID pengguna** tidak menetapkan jenis identitas akun. Form memeriksa isian kosong, menampilkan pesan, dan mengosongkan kata sandi setelah kedua isian terisi. Uji dengan data contoh tidak menghasilkan permintaan jaringan atau perubahan pada localStorage dan sessionStorage saat mengisi dan mengirim form. |
| Panduan | Petunjuk pemasangan untuk Chrome di komputer dan Android serta Safari di iPhone dan iPad. Ada penjelasan tentang koneksi awal, risiko kehilangan data dan cadangan. Panduan mengacu pada edisi Offline setelah dirilis. |
| Lingkungan build | Mode lokal, pratinjau HTTPS dan produksi memiliki hasil terpisah. Pratinjau memerlukan dua origin uji yang berbeda. Tujuan tautan ketiga mode diperiksa pada hasil build secara lokal. Konfigurasi ada di `apps/landing/` dan perintahnya tercantum di README. |
| Pengujian | `npm run check` lulus, termasuk format, lint, typecheck, 35 uji unit dan tiga build. Sebanyak 21 uji Playwright lulus di Chromium 158 pada desktop 1440 × 900, tablet 768 × 1024 dan HP 360 × 800. Pengujian mencakup akses keyboard, emulasi sentuhan dan lebar halaman. Tampilan juga diperiksa pada lebar 320 piksel. |

**Batas uji lokal.** Pengujian menggunakan emulasi. Hasil ini tidak mencakup uji perangkat fisik, pemasangan PWA, penggunaan tanpa jaringan, autentikasi, pendaftaran akun, deployment, atau perubahan DNS. Konfirmasikan identitas login ketika merancang autentikasi Online pada Tahap 7. Verifikasi alamat produksi beserta HTTPS dan pemuatan ulang rute pada Tahap 8. Kriteria lintas tahap di Bagian 16 tetap berlaku.

**Peninjauan langsung dan kontak WhatsApp, 31 Desember 2026**

Tahap 2 masuk ke `main` melalui [PR #1](https://github.com/hand24guns/exposia-ziswaf/pull/1) pada [commit ffce1b9](https://github.com/hand24guns/exposia-ziswaf/commit/ffce1b9a27918393d2cec1f0452b9744b379d43f). Beranda di `amilin.exposia.web.id` menggunakan `noindex, nofollow, noarchive` selama peninjauan sesuai Bagian 3.6. Pertahankan pengaturan ini selama review. Tinjau ulang sebelum rilis publik.

Pemilik meminta kontak WhatsApp pada beranda sesuai Bagian 3.1. Pemeriksaan format, lint, tipe, 35 uji unit, tiga build dan 33 uji Playwright lulus. Simulasi memeriksa tujuan dan isi draf dengan mencegat permintaan ke WhatsApp. Pengujian mencakup cara menutup panel, navigasi keyboard, layar pendek dan tautan langsung pada browser tanpa Popover.

Perbandingan build lokal pada 13 ukuran layar di Chromium menunjukkan empat permintaan saat membuka beranda dan CLS 0 pada kedua versi. Ukuran gabungan JavaScript dan CSS terkompresi gzip bertambah sekitar 3,3 kB. Angka ini berlaku untuk simulasi lokal. Performa lapangan, peringkat pencarian dan penerimaan pesan di perangkat fisik belum diukur.

**Penutupan Tahap 2 pada 1 Januari 2027.** Pemilik menyetujui penutupan setelah peninjauan langsung. Perubahan WhatsApp masuk ke `main` melalui [PR #2](https://github.com/hand24guns/exposia-ziswaf/pull/2) pada [commit f944b7f](https://github.com/hand24guns/exposia-ziswaf/commit/f944b7fc00464b377c458edfb715c63f1da93c06). Pemeriksaan di situs mencakup panel WhatsApp, panduan instalasi, kedua tombol edisi, tautan Daftar serta muat ulang halaman login dan registrasi. Login dan pendaftaran Online tetap berupa pratinjau sampai Tahap 7.

### Tahap 3: Offline PWA

| Langkah | Ruang lingkup | Status per 2 Januari 2027 |
|---|---|---|
| 3.1 | Manifest, ikon, halaman pemasangan dan panduan perangkat | Tayang di Cloudflare. Uji pemasangan pada HP fisik masih terbuka. |
| 3.2 | Service Worker, cache aplikasi, uji tanpa jaringan dan deployment untuk uji HP | Tayang di Cloudflare. Uji tanpa jaringan di Chromium lulus. Uji di HP fisik masih terbuka. |
| 3.3 | Skema Dexie, IndexedDB dan migrasi | Masuk ke `main` dan tayang di Cloudflare. Uji migrasi lulus. Penyimpanan lokal siap pada pemeriksaan HTTPS. |
| 3.4 | Registrasi awal dan identitas organisasi | Masuk ke `main` dan tayang di Cloudflare. Formulir dan validasi diperiksa lewat HTTPS. Uji di HP fisik masih terbuka. |
| 3.5 | Login, logout dan sesi lokal | Masuk ke `main` dan tayang di Cloudflare. Uji lokal tanpa jaringan dengan akun 3.4 lulus. Uji di HP fisik masih terbuka. |
| 3.6 | Pengguna lokal, peran, master izin operasional dan pengaturan | Masuk ke `main` dan tayang di Cloudflare. Pembaruan dari versi 3.5 dan uji lokal tanpa jaringan lulus. Uji di HP fisik masih terbuka. |
| 3.7 | Kerangka dashboard dan pengujian menyeluruh tanpa jaringan | Masuk ke `main` dan tayang di Cloudflare. Pembaruan dari versi 3.6 dan uji lokal tanpa jaringan lulus. Uji di HP fisik masih terbuka. |

Kebijakan retensi Offline ada di Bagian 7.4, peran di Bagian 7.5, registrasi awal di Bagian 7.6 dan sesi di Bagian 7.7. Pengaturan dan audit Tahap 3.6 mengikuti Bagian 8.7. Dashboard Tahap 3.7 mengikuti Bagian 7.8.

**Hasil uji Tahap 3.1–3.2 pada 1 Januari 2027**

- Target Offline menggunakan `vite-plugin-pwa` 2.0.0 dan Workbox 7.4.1. Manifest memakai nama **EXPOSIA ZISWAF Offline**, nama pendek **ZISWAF**, mode `standalone`, alamat awal dan cakupan `/`. Ikon PNG tersedia dalam ukuran 192 dan 512 piksel, termasuk versi maskable 512 piksel dan ikon Apple 180 piksel.
- Tampilkan **Pasang aplikasi** saat browser menyediakan dialog pemasangan, atau **Cara memasang** untuk petunjuk manual. Aplikasi yang terbuka dalam mode mandiri menyediakan tombol **Muat ulang**.
- Worker browser `/sw.js` menyimpan delapan berkas build dalam cache `amilin-offline-shell`. Workbox melacak revisi aset dan membersihkan entri lama saat aktivasi. Halaman meminta konfirmasi dari Service Worker yang mengontrolnya sebelum menampilkan **Siap digunakan tanpa internet**. Jika cache belum lengkap, **Coba lagi** memeriksa dan mengambil kembali berkas yang hilang.
- `npm run check` lulus, termasuk 35 uji unit dan tiga build. Sebanyak 48 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Pengujian memeriksa manifest, ukuran ikon, isolasi origin, panduan, keadaan cache parsial, pemulihan dan pembukaan tab baru tanpa jaringan. Pemeriksaan tambahan berhasil membuka halaman tanpa jaringan setelah proses browser ditutup lalu dijalankan lagi dengan profil yang sama.
- Uji otomatis menyimulasikan pembatalan dan konfirmasi instalasi. Pemasangan melalui dialog OS, tampilan ikon serta pembukaan melalui ikon pada HP fisik tetap harus dibuktikan di perangkat. Gunakan urutan pada Bagian 4.1. Simpan hasil uji HP terpisah dari hasil emulasi.

**Deployment untuk uji HP pada 1 Januari 2027**

Perubahan aplikasi masuk ke `main` melalui [PR #3](https://github.com/hand24guns/exposia-ziswaf/pull/3) pada [commit 819cb62](https://github.com/hand24guns/exposia-ziswaf/commit/819cb62f952faf19000e7ee28ff6b22aaad3aa49). Isi 53 berkas pada cabang yang digabungkan cocok dengan salinan yang diuji. Instalasi bersih menghasilkan build Offline dan landing yang identik dengan hasil uji.

| Worker | Versi aktif saat pemeriksaan | Hasil pemeriksaan langsung |
|---|---|---|
| [amilin-offline](https://amilin-off.exposia.web.id/) | `6d28decb` (100%) | Halaman menampilkan **Siap digunakan tanpa internet** saat pertama dibuka dan setelah dimuat ulang. Panduan pemasangan dapat dibuka. |
| [amilin-landing](https://amilin.exposia.web.id/) | `77b8e9b3` (100%) | **Gunakan Offline** membuka PWA hingga status siap. Petunjuk Android dan tujuan WhatsApp sesuai. **Gunakan Online**, muat ulang `/login` dan **Daftar** tetap membuka pratinjau yang sesuai. |

Deployment ini mempertahankan domain dan Worker Online yang ada. Pengujian tanpa jaringan dilakukan pada build lokal, sedangkan pemeriksaan HTTPS dilakukan dengan jaringan aktif. Saat pemilik menguji di HP, catat perangkat dan browser, apakah ikon muncul, apakah **Siap digunakan tanpa internet** tampil saat dibuka dari ikon, serta hasil buka ulang dan **Muat ulang** dengan data seluler dan Wi-Fi mati.

**Hasil Tahap 3.3 pada 1 Januari 2027**

Pemilik menyetujui Tahap 3.3 dan menetapkan retensi Offline. Pekerjaan di [cabang Phase 3.3](https://github.com/hand24guns/exposia-ziswaf/tree/phase-3-3-offline-storage) dimulai dari [commit 30742a9](https://github.com/hand24guns/exposia-ziswaf/commit/30742a943308025bf80d115f4bfe243a059f73fd). Skema dan migrasi dijelaskan di Bagian 8.5.

| Pemeriksaan | Hasil |
|---|---|
| Pembukaan PWA | Status **Siap digunakan tanpa internet** menunggu cache lengkap dan database lokal yang valid. Aplikasi meminta penyimpanan persisten jika tersedia. Penolakan izin ini memunculkan peringatan dan tetap memungkinkan akses selama IndexedDB dapat dibuka. |
| Integritas | Uji dengan data contoh mempertahankan identitas instalasi, transaksi void, alasan, rincian dan audit saat migrasi. Metadata yang rusak membatalkan migrasi. Percobaan menulis item dengan ID duplikat membatalkan penulisan seluruh transaksi uji. |
| Kualitas | `npm run check` lulus untuk format, lint, tipe, 46 uji unit dan tiga build. Sebanyak 60 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Cakupan mencakup isolasi origin, akses tanpa jaringan, pemulihan izin, tab yang menahan migrasi dan penolakan database yang lebih baru. |
| Pembaruan dari 3.2 | Uji tambahan di profil Chromium yang sama berhasil memperbarui Service Worker, membuka versi 3.3, menutup browser, mematikan server dan membuka ulang tanpa jaringan. UUID instalasi tetap sama. |

Batas pengujian mencakup pratinjau dan data contoh. Antarmuka registrasi, autentikasi, pengaturan pengguna, transaksi, void, audit operasional, serta ekspor dan impor mengikuti tahap masing-masing. Saat uji lokal Tahap 3.3 selesai, pengujian pada HP fisik dan deployment masih tertunda. Pemilik kemudian menyetujui Tahap 3.4.

**Hasil Tahap 3.4 pada 1 Januari 2027**

Pekerjaan di [cabang Phase 3.4](https://github.com/hand24guns/exposia-ziswaf/tree/phase-3-4-offline-registration) melanjutkan [commit a3fb128](https://github.com/hand24guns/exposia-ziswaf/commit/a3fb128c19dbae7e60204417cf90c0a74347d76f) dari cabang Tahap 3.3. Seluruh 58 berkas awal cocok dengan salinan GitHub.

| Pemeriksaan | Hasil |
|---|---|
| Registrasi | Formulir `/daftar` berfungsi tanpa jaringan. Tombol **Daftar** tersedia setelah cache dan database siap pada instalasi kosong. Registrasi tidak membuat sesi atau menampilkan data akun di halaman awal. |
| Integritas | Uji dua tab hanya menghasilkan satu organisasi, akun, kredensial dan audit. Simulasi kegagalan saat menyimpan audit membatalkan seluruh pendaftaran dan percobaan berikutnya berhasil. Uji migrasi memeriksa data lama, versi yang tidak didukung dan pembatalan perubahan saat terjadi kesalahan. |
| Kualitas | `npm run check` lulus untuk format, lint, tipe, 77 uji unit dan tiga build. Sebanyak 72 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Tampilan diperiksa hingga lebar 320 piksel. Hasil build landing dan Online tetap sama. |
| Pembaruan PWA | Di profil Chromium yang sama, pembaruan dari build 3.3 ke 3.4 mempertahankan UUID instalasi. Setelah server dimatikan dan browser dibuka ulang tanpa jaringan, muat ulang `/daftar` serta pendaftaran berhasil. Setelah browser dibuka ulang lagi, pendaftaran tetap terkunci. |

**Penggabungan dan deployment Tahap 3.3–3.4 pada 1 Januari 2027**

[PR #4](https://github.com/hand24guns/exposia-ziswaf/pull/4) menggabungkan kedua tahap ke `main` melalui [commit d534dde](https://github.com/hand24guns/exposia-ziswaf/commit/d534dde4f5ee6d4cfe0e705df79664813c189948). Isi seluruh 66 berkas hasil penggabungan cocok dengan salinan yang diuji. Setelah instalasi bersih dari `main`, `npm run check` lulus, termasuk 77 uji unit dan ketiga build. Seluruh 72 uji Playwright lulus. Setelah pembaruan langsung dari 3.2 ke 3.4 di Chromium, pendaftaran berhasil tanpa jaringan. Saat browser dibuka ulang, UUID instalasi tetap sama dan pendaftaran kedua terkunci.

- Pada pukul 14.46 WIB, Cloudflare menerbitkan versi `c02bd94f` menggantikan `6d28decb` pada Worker `amilin-offline`. Status **Ready** dengan 100% trafik. Worker landing dan Online, DNS serta binding tidak berubah.
- Paket unggahan berisi sepuluh berkas hasil build Offline dan `daftar.html`, salinan persis `index.html`. Perbarui salinan ini saat menyiapkan paket berikutnya agar [alamat pendaftaran](https://amilin-off.exposia.web.id/daftar) dapat dibuka langsung sebelum Service Worker aktif. Pengaturan ada di README.
- Pemeriksaan HTTPS dengan jaringan aktif menunjukkan **Siap digunakan tanpa internet** dan **Penyimpanan lokal siap**. Tombol **Daftar**, akses langsung dan muat ulang `/daftar` membuka formulir. Pengiriman formulir kosong menampilkan enam pesan validasi. Nomor telepon atau WhatsApp tetap opsional. Tidak ada akun yang dibuat saat pemeriksaan di domain publik.

**Batas tahap.** Pendaftaran hingga berhasil dan pembukaan ulang tanpa jaringan diuji pada build lokal dengan data contoh. Uji pemasangan dan pemakaian tanpa jaringan di HP fisik masih terbuka. Pemilik kemudian menyetujui Tahap 3.5.

**Hasil Tahap 3.5 pada 1 Januari 2027**

Pekerjaan di cabang lokal `phase-3-5-offline-login` dimulai dari isi `main` pada [commit d98f6ef](https://github.com/hand24guns/exposia-ziswaf/commit/d98f6ef0fd500b0d39bf67c77edff79ea04860c4). Dokumen ini juga memuat keputusan tentang reset dari versi 1.11.2. Pemilik menetapkan akses semua akun aktif dan masa sesi pada Bagian 7.5 dan 7.7.

| Pemeriksaan | Hasil |
|---|---|
| Alur pengguna | Pendaftaran tetap satu kali dan tidak membuat sesi. Setelah login, pengguna melihat nama, peran, organisasi dan tombol **Keluar**. Petunjuk instalasi di landing disesuaikan dengan alur Offline. Hasil build Online tetap sama. |
| Autentikasi | Uji mencakup ketiga peran, penolakan akun nonaktif, kata sandi yang tidak cocok, perubahan akun saat verifikasi, kredensial rusak serta pembatalan login tertunda. Login ditolak jika audit gagal. Pengguna tetap bisa keluar jika audit gagal. |
| Sesi dan privasi | Sesi tetap aktif setelah simulasi dua jam tanpa aktivitas. Tab baru, muat ulang, buka ulang dan simulasi pemulihan halaman meminta login lagi. Uji login dan keluar tidak menemukan permintaan jaringan, penulisan sesi ke Web Storage atau kredensial di audit. |
| Pembaruan dari 3.4 | Build awal cocok dengan paket Offline 3.4 yang digunakan untuk deployment. Setelah pendaftaran contoh dan pembaruan Service Worker ke 3.5, browser ditutup dan server dimatikan. Pada profil Chromium yang sama, akun 3.4 dapat masuk tanpa jaringan. Setelah browser ditutup saat sesi aktif dan dibuka kembali, aplikasi meminta login. UUID instalasi dan data di luar tambahan audit tetap sama. |
| Kualitas | `npm run check` lulus untuk format, lint, tipe, 88 uji unit dan tiga build. Seluruh 84 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Tampilan juga diperiksa hingga lebar 320 piksel. Pengulangan setelah instalasi bersih dengan `npm ci --strict-peer-deps` menghasilkan tiga build identik dan jumlah uji lulus yang sama. |

**Penggabungan dan verifikasi.** [PR #5](https://github.com/hand24guns/exposia-ziswaf/pull/5) menggabungkan 17 berkas baru atau berubah dari `phase-3-5-offline-login` ke `main` pada [commit 1072099](https://github.com/hand24guns/exposia-ziswaf/commit/1072099b202a900755d8d9ea6bcf3a897efbbfc0). Seluruh 73 berkas dalam arsip hasil penggabungan identik dengan salinan yang diuji. Instalasi bersih, pemeriksaan kode, 88 uji unit, 84 uji browser dan uji pembaruan dari 3.4 lulus kembali. Paket Cloudflare berasal dari build arsip tersebut. Perubahan dalam `EXPOSIA-ZISWAF-Phase-3.5.patch` sudah masuk ke `main` dan tidak perlu diterapkan lagi.

**Deployment dan pemeriksaan HTTPS pada 1 Januari 2027**

| Worker | Waktu WIB | Versi aktif | Hasil pemeriksaan |
|---|---|---|---|
| [amilin-offline](https://amilin-off.exposia.web.id/) | 16.23 | `3a5c124b` menggantikan `c02bd94f` | Halaman awal menampilkan **Siap digunakan tanpa internet** dan **Penyimpanan lokal siap** setelah dimuat ulang. Akses langsung dan muat ulang [formulir pendaftaran](https://amilin-off.exposia.web.id/daftar) berhasil. Formulir kosong memicu enam peringatan. **Kembali** menampilkan halaman awal. |
| [amilin-landing](https://amilin.exposia.web.id/) | 16.24 | `36e8d1df` menggantikan `77b8e9b3` | Panduan menjelaskan pendaftaran satu kali dan login lokal. **Gunakan Offline** membuka PWA hingga siap. Akses langsung dan muat ulang [login Online](https://amilin.exposia.web.id/login) berhasil. Tautan **Daftar** mengarah ke `https://amilin-on.exposia.web.id/register`. |

Cloudflare menampilkan **Ready** dengan 100% trafik pada masing-masing versi. Worker Online, DNS dan binding basis data tetap sama.

**Batas tahap.** Pengujian login dengan akun contoh, logout dan pembukaan ulang tanpa jaringan dilakukan pada build lokal. Pemeriksaan HTTPS menggunakan instalasi kosong tanpa mendaftarkan akun. Uji pemasangan, akses dari ikon, kinerja login dan pembukaan ulang tanpa jaringan pada HP fisik masih terbuka. Gunakan profil uji dan data contoh. Master izin, pengelolaan pengguna, dashboard, reset dan transaksi belum tersedia.

**Hasil Tahap 3.6 pada 1 Januari 2027**

Pemilik menyetujui Tahap 3.6 dan kebijakan izin Offline pada Bagian 7.5. Cabang lokal `phase-3-6-offline-settings` berawal dari isi `main` pada [commit 7d87779](https://github.com/hand24guns/exposia-ziswaf/commit/7d87779798521b73e92e9e13909f477836aa3d67). Seluruh 73 berkas awal cocok dengan arsip GitHub.

| Pemeriksaan | Hasil |
|---|---|
| Akun dan hak akses | Pembuatan akun, perubahan nama, peran, penonaktifan, aktivasi kembali dan login teruji tanpa jaringan. Admin dan Staf hanya melihat izin sendiri. Memiliki seluruh izin operasional tetap tidak memberikan akses pengelolaan. |
| Data dan dua tab | Perubahan izin terlihat di tab lain. Perubahan peran atau status mengakhiri sesi lama dan menutup pengaturan yang terbuka. Benturan username dan formulir versi lama ditolak. Dua Superadmin yang mencoba saling menonaktifkan tetap menyisakan satu Superadmin aktif. Kegagalan audit membatalkan penulisan pengguna, kredensial, organisasi atau izin. |
| Pembaruan PWA | Setelah pendaftaran dan login contoh pada 3.5, pembaruan Service Worker ke 3.6 mempertahankan identitas instalasi, organisasi, akun dan kredensial awal. Setelah server dimatikan dan browser dijalankan lagi tanpa jaringan, akun lama dapat masuk, membuat akun Staf dan memberinya izin melihat laporan. Setelah browser ditutup dan dibuka kembali, akun baru dapat masuk dan izin tetap tersimpan. |
| Kualitas | `npm run check` lulus untuk format, lint, pemeriksaan tipe, 110 uji unit dan tiga build. Sebanyak 99 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Tampilan juga diperiksa pada lebar 320 piksel. Aset build landing dan Online sama dengan versi awal. |

**Penggabungan dan deployment Tahap 3.6 pada 1 Januari 2027**

[PR #6](https://github.com/hand24guns/exposia-ziswaf/pull/6) menggabungkan sembilan commit dari [cabang Tahap 3.6](https://github.com/hand24guns/exposia-ziswaf/tree/phase-3-6-offline-settings) ke `main` pada [commit c7e93b1](https://github.com/hand24guns/exposia-ziswaf/commit/c7e93b12f4f7e680f4801e96a859552a8f2840f9). Seluruh 86 berkas di arsip hasil penggabungan cocok dengan salinan yang diuji. Perubahan dalam `EXPOSIA-ZISWAF-Phase-3.6.patch` sudah masuk ke `main` dan tidak perlu diterapkan lagi.

- **Build rilis.** Setelah instalasi bersih dari arsip hasil merge, `npm run check`, 110 uji unit, 99 uji browser serta pengujian pembaruan dari 3.5 kembali lulus. Ketiga build identik dengan hasil pengujian sebelum merge.
- **Cloudflare.** Pada pukul 21.32 WIB, versi `06f21efa` menggantikan `3a5c124b` pada Worker `amilin-offline` dengan status **Ready** dan 100% trafik. Paket berisi sepuluh berkas build Offline beserta `daftar.html` yang identik dengan `index.html`. Worker landing dan Online, DNS serta binding tetap sama.
- **Pemeriksaan HTTPS.** Pada [pratinjau Offline](https://amilin-off.exposia.web.id/), muat ulang pertama masih menampilkan berkas 3.5. Setelah muat ulang kedua, nama berkas JavaScript dan CSS cocok dengan build 3.6. Halaman menampilkan **Siap digunakan tanpa internet** dan **Penyimpanan lokal siap**. Akses langsung dan muat ulang [formulir pendaftaran](https://amilin-off.exposia.web.id/daftar) berhasil. Pengiriman formulir kosong memunculkan enam pesan validasi. Tombol **Kembali** membuka halaman awal. Tidak ada akun yang dibuat di domain publik.

**Batas tahap.** Login, pengelolaan pengguna, perubahan izin serta penggunaan tanpa jaringan diuji dengan data contoh pada build lokal. Uji di HP fisik masih terbuka. Pada versi 3.6, dashboard, transaksi, laporan, ekspor, restore, merge dan reset belum tersedia.

**Hasil Tahap 3.7 pada 2 Januari 2027**

Pemilik menyetujui pengerjaan Tahap 3.7. Seluruh 86 berkas awal cabang lokal `phase-3-7-offline-dashboard` cocok dengan arsip `main` pada [commit ef96243](https://github.com/hand24guns/exposia-ziswaf/commit/ef96243cc7714d4325a2c4cc308d3a38cd998258). Dashboard memakai profil dan pemeriksaan izin yang sudah ada. Skema Dexie versi 3, dependensi dan rute PWA tetap sama.

| Pemeriksaan | Hasil |
|---|---|
| Alur tanpa jaringan | Dari landing lokal, **Gunakan Offline** membuka PWA sampai siap. Setelah proses Chromium ditutup, aplikasi dapat dibuka kembali tanpa jaringan. Pendaftaran, login, pengaturan dan pembuatan akun Staf berhasil. Setelah proses ditutup lagi saat Superadmin masih aktif, aplikasi meminta login dan Staf dapat masuk dengan izin terakhir. |
| Akses dan privasi | Kartu mengikuti perubahan izin di tab lain, termasuk saat kedua izin pencatatan dicabut. Jika `BroadcastChannel` tidak tersedia, aplikasi membaca ulang profil saat tab mendapat fokus. Simulasi matriks yang rusak mengembalikan pengguna ke formulir login tanpa menampilkan identitas atau dashboard. |
| Pembaruan dari 3.6 | Pada satu profil uji berisi dua akun dan izin yang disesuaikan, pembaruan Service Worker mengganti aset lama dan mempertahankan isi sepuluh tabel, termasuk UUID instalasi dan audit. Setelah server dihentikan, pembukaan ulang, login Staf, pergantian ke Superadmin dan pembaruan nama organisasi berhasil. Pembukaan ulang kedua meminta login dan mempertahankan perubahan. |
| Kualitas | `npm run check` lulus, termasuk pemeriksaan format, lint, tipe, 110 uji unit dan tiga build. Seluruh 114 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. Lima skenario baru dijalankan pada masing-masing ukuran layar. Uji tambahan mencakup lebar 320 piksel, nama panjang dan keyboard. Aset build landing dan Online tetap identik dengan versi awal. |

**Penggabungan dan deployment Tahap 3.7 pada 2 Januari 2027**

[PR #7](https://github.com/hand24guns/exposia-ziswaf/pull/7) menggabungkan empat commit dari [cabang Tahap 3.7](https://github.com/hand24guns/exposia-ziswaf/tree/phase-3-7-offline-dashboard) ke `main` pada [commit 2f34fdf](https://github.com/hand24guns/exposia-ziswaf/commit/2f34fdf91e756f5b962d337d73a605d55fc4dd66). Seluruh 88 berkas dalam arsip hasil penggabungan cocok dengan salinan yang diuji. Perubahan dalam `EXPOSIA-ZISWAF-Phase-3.7.patch` sudah masuk ke `main` dan tidak perlu diterapkan lagi.

- **Build rilis.** Setelah instalasi bersih dari arsip hasil merge, `npm run check`, 110 uji unit, 114 uji Playwright dan uji pembaruan dari 3.6 kembali lulus. Ketiga build identik dengan hasil pengujian sebelum merge. Dalam simulasi pembaruan, isi sepuluh tabel tetap sama.
- **Cloudflare.** Worker `amilin-offline` beralih dari `06f21efa` ke `d5f864f2` pada pukul 04.40 WIB dengan status **Ready** dan 100% trafik. Paket berisi sepuluh berkas build Offline dan `daftar.html` yang identik dengan `index.html`. Deployment ini tidak mengubah Worker landing atau Online, DNS maupun D1.
- **Pemeriksaan HTTPS.** Pada [pratinjau Offline](https://amilin-off.exposia.web.id/), muat ulang pertama masih memakai aset 3.6. Setelah muat ulang kedua, nama berkas JavaScript dan CSS cocok dengan build 3.7. Halaman menampilkan **Siap digunakan tanpa internet** dan **Penyimpanan lokal siap**. Akses langsung dan muat ulang [halaman pendaftaran](https://amilin-off.exposia.web.id/daftar) berhasil. Formulir kosong menandai enam kolom wajib, lalu **Kembali** membuka halaman awal. Tidak ada akun baru yang dibuat di domain publik.

**Batas pengujian.** Pengujian login, hak akses dan penggunaan tanpa jaringan memakai data contoh pada build lokal. Pemasangan melalui sistem operasi, pembukaan dari ikon, kinerja login dan penggunaan dalam mode pesawat pada HP fisik masih perlu diperiksa. Kartu pencatatan hanya berupa pratinjau. Transaksi, laporan, cadangan dan reset belum tersedia.

**Penutupan Tahap 3 pada 2 Januari 2027**

Pemilik menyetujui penutupan Tahap 3 dan dimulainya Tahap 4. Seluruh langkah 3.1–3.7 sudah masuk ke `main` dan tayang di Cloudflare. Isi 88 berkas awal cocok dengan [commit 86e44ad di GitHub](https://github.com/hand24guns/exposia-ziswaf/commit/86e44adb77166fbadb4672aea54eff1c314c76ae). Saat diuji ulang, seluruh 110 uji unit dan 114 uji Playwright lulus. Hasil build ketiga aplikasi identik dengan hasil build rilis 3.7.

**Uji pada HP fisik masih terbuka.** Catat model perangkat dan browser saat menguji pemasangan dari browser, pembukaan dari ikon, login dan pembukaan ulang dalam mode pesawat dengan Wi-Fi mati. Periksa pergantian akun dan perubahan izin. Pertahankan data situs saat memperbarui aplikasi. Hasil emulasi tidak mencakup pengujian ini.

### Tahap 4: Domain dan transaksi

Tahap 4 mengembangkan aturan bersama dan alur transaksi Offline secara bertahap. Pembagian berikut adalah rencana kerja. Lingkup 4.2 dan seterusnya dapat disesuaikan setelah keputusan pada Bagian 15.

| Langkah | Pekerjaan | Status per 2 Januari 2027 |
|---|---|---|
| 4.1 | Master kategori, status aktif dan kecocokan jenis aset | Masuk ke `main` dan tayang di Cloudflare. Uji lokal pembaruan dari 3.7 lulus. Uji di HP fisik masih terbuka. |
| 4.2 | Master pihak untuk pemberi, penerima dan kelompok penerima | Belum dimulai. Konfirmasi kategori mustahik dan data wajib sebelum menetapkan skema penerima sesuai butir 3. |
| 4.3 | Aturan transaksi dan rincian aset, referensi pihak, salinan nama, penyimpanan atomik dan audit | Belum dimulai. Pastikan keputusan terkait sebelum menerapkan validasi besaran. |
| 4.4 | Penerimaan, termasuk zakat fitrah beberapa orang dalam satu transaksi | Belum dimulai. Konfirmasi acuan dan cara input nominal sesuai butir 1 dan 2. |
| 4.5 | Penyaluran kepada individu dan kelompok | Belum dimulai. Gunakan aturan penerima dari 4.2. |
| 4.6 | Pembatalan dengan alasan dan audit, tanpa menghapus transaksi atau rincian | Belum dimulai. |
| 4.7 | Uji seluruh alur tanpa jaringan, termasuk fitrah beberapa orang, kelompok, pergantian petugas dan pembatalan | Belum dimulai. |

**Tahap 4.1 pada 2 Januari 2027**

Pengembangan dimulai dari isi `main` yang diperiksa saat penutupan Tahap 3. Keputusan pemilik tentang kategori tercatat di Bagian 5.6. Dependensi, rute dan skema Dexie tetap sama.

| Pemeriksaan | Hasil |
|---|---|
| Kualitas | `npm run check` lulus, termasuk format, lint, pemeriksaan tipe, 124 uji unit dan tiga build. Hasil build landing dan Online identik dengan 3.7. Seluruh 126 uji Playwright lulus di Chromium 158 pada desktop, tablet dan HP emulasi. |
| Antarmuka | Dua belas uji browser baru memeriksa perubahan status tanpa jaringan, pembaruan dashboard Staf, benturan revisi dan tabel kategori yang tidak lengkap. Pemeriksaan tambahan pada lebar 320–1440 piksel mencakup navigasi, teks status dan tombol simpan. |
| Akses dan data | Superadmin dapat menyimpan beberapa perubahan sekaligus. Admin dan Staf tidak dapat mengubah status meskipun memiliki semua izin operasional. Uji pembatalan penulisan saat audit gagal dan benturan revisi antartab lulus. Contoh transaksi void, alasan, item dan audit lama tetap sama setelah kategori dinonaktifkan lalu diaktifkan kembali. |
| Pembaruan dari 3.7 | Simulasi pada profil Chromium dengan dua akun dan izin khusus mempertahankan isi sepuluh tabel setelah pembaruan Service Worker. Setelah server dimatikan, Staf dan Superadmin bisa masuk bergantian. Penonaktifan Wakaf bertahan setelah browser ditutup dan dibuka lagi. Aktivasi kembali mempertahankan enam UUID dan kedua peristiwa audit. |

**Penggabungan dan deployment Tahap 4.1 pada 2 Januari 2027**

[PR #8](https://github.com/hand24guns/exposia-ziswaf/pull/8) menggabungkan perubahan pada 18 berkas dari cabang `phase-4-1-categories` ke `main` pada [commit a4029a1](https://github.com/hand24guns/exposia-ziswaf/commit/a4029a1e398d9b8e006f477e1b920ed0a6b82a50). Isi seluruh 94 berkas hasil penggabungan cocok dengan versi yang diuji. Perubahan dalam `EXPOSIA-ZISWAF-Phase-4.1.patch` sudah masuk ke `main` dan tidak perlu diterapkan lagi.

- **Build rilis.** Pengujian ulang pada salinan terpisah dari arsip kode menggunakan dependensi yang telah terpasang dan diperiksa dengan `npm ls --all`. Seluruh pemeriksaan `npm run check`, 124 uji unit, 126 uji Playwright dan simulasi pembaruan dari 3.7 lulus. Ketiga build identik dengan hasil pengujian awal.
- **Cloudflare.** Worker `amilin-offline` beralih dari `d5f864f2` ke `8ec5041e` pada pukul 16.02 WIB dengan status **Ready** dan 100% trafik. Paket berisi sepuluh berkas build Offline dan salinan `index.html` bernama `daftar.html`. Worker landing dan Online, DNS serta D1 tidak diubah.
- **Pemeriksaan HTTPS.** [Halaman awal](https://amilin-off.exposia.web.id/) memuat `index-BrVc8Mfp.js` dan `index-C9cnjcfv.css` sesuai build 4.1 serta menampilkan **Siap digunakan tanpa internet** dan **Penyimpanan lokal siap**. Akses langsung dan muat ulang [halaman pendaftaran](https://amilin-off.exposia.web.id/daftar) berhasil. Formulir kosong menampilkan enam pesan validasi. Tombol **Kembali** membuka halaman awal. Tidak ada akun yang dibuat di domain publik.

**Batas pengujian dan fitur.** Pengaturan kategori, hak akses, riwayat dan penggunaan tanpa jaringan diuji secara lokal dengan data contoh. Pengujian dari ikon aplikasi dan dalam mode pesawat pada HP fisik masih terbuka. Tahap 4.1 mencakup pengaturan kategori dan daftar kategori aktif di dashboard. Formulir penerimaan, penyaluran dan aturan perhitungan zakat belum tersedia. Tiga keputusan pada butir 1–3 Bagian 15 tetap terbuka.

### Tahap 5: Laporan dan cetak
- Laporan per kategori dan aset.
- Filter periode.
- Cetak.
- Validasi total dan rekonsiliasi dengan transaksi sumber.

### Tahap 6: JSON backup dan import
- Export.
- Validasi schema.
- Restore dengan backup sebelum overwrite.
- Merge dengan deteksi konflik.
- Uji file rusak, versi schema berbeda, dan data duplikat.

### Tahap 7: Online Edition
- Worker API.
- D1 schema dan migrations.
- Registrasi organisasi dan akun administrator di `/register` melalui tautan **Daftar** pada form login.
- Hubungkan form login ke autentikasi server Online. Uji akses ke dashboard setelah pengguna masuk dari domain landing page.
- Membership dan role.
- Tenant isolation.
- Repository/API adapter.
- Import data dengan validasi server.

### Tahap 8: Deployment dan hardening
- Pasang domain produksi sesuai Bagian 3 dan periksa HTTPS pada ketiga hostname.
- Verifikasi ketiga tujuan navigasi pada Bagian 3.1, akses langsung dan muat ulang halaman login serta registrasi, dan cakupan Service Worker pada Offline.
- Environment dan secrets.
- Backup database Online.
- Monitoring dan logging.
- Security review.
- Uji akses lintas tenant.
- Uji pemulihan dan prosedur operasional.

## 14. Aturan Kerja untuk AI Agent

AI Agent wajib mengikuti aturan berikut:

1. Baca dokumen ini sebelum implementasi.
2. Jangan mengubah keputusan arsitektur utama tanpa menjelaskan alasan, dampak, dan meminta persetujuan.
3. Jangan membuat fitur yang belum diminta hanya karena dianggap umum.
4. Jangan mengarang field, aturan zakat, atau perhitungan agama. Jika aturan fikih atau kebijakan lembaga belum ditentukan, tandai sebagai keputusan yang perlu dikonfirmasi.
5. Pisahkan domain logic dari komponen UI dan storage.
6. Semua input harus divalidasi di frontend dan backend sesuai konteks.
7. Semua endpoint Online wajib tenant-aware.
8. Jangan pernah mempercayai tenant ID dari browser sebagai otorisasi.
9. Gunakan migration untuk perubahan schema.
10. Jangan menghapus transaksi permanen sebagai alur normal.
11. Jangan menggabungkan satuan aset yang berbeda dalam laporan.
12. Buat test untuk aturan bisnis penting.
13. Jalankan `typecheck`, test, dan build setelah perubahan yang relevan.
14. Jangan menyatakan test/build berhasil jika belum benar-benar dijalankan.
15. Dokumentasikan asumsi, keputusan, dan keterbatasan.
16. Jika persyaratan ambigu dan berdampak pada data atau keamanan, tanyakan sebelum implementasi.
17. Utamakan implementasi sederhana, terbaca, dan mudah dirawat dibanding abstraksi berlebihan.

## 15. Keputusan yang Masih Harus Ditetapkan

Pada Tahap 1 pemilik menyelesaikan butir 4 (nominal uang, Bagian 6.1) dan menetapkan nama peran pada butir 5 (Bagian 7.5). Pada Tahap 3.3 pemilik menyelesaikan butir 9 untuk Offline (Bagian 7.4). Pada Tahap 3.4 pemilik menetapkan identitas organisasi dan akun pertama untuk Offline (butir 8, Bagian 7.6). Pada Tahap 3.5 pemilik menetapkan izin masuk dan keluar serta kebijakan sesi Offline (butir 5, Bagian 7.5 dan 7.7). Tahap 3.6 menetapkan izin per peran untuk Offline (butir 5, Bagian 7.5). Delapan butir di bawah masih memerlukan keputusan penuh atau sebagian, termasuk cakupan Online untuk butir 8 dan 9. Nomor awal dipertahankan untuk pelacakan. Jika pekerjaan yang bergantung pada suatu jawaban dimajukan, minta konfirmasi sebelum mengimplementasikannya.

| No. | Pertanyaan untuk pemilik | Bagian yang bergantung pada jawaban | Waktu konfirmasi |
|---|---|---|---|
| 1 | Siapa yang menetapkan besaran zakat fitrah, apa sumbernya dan untuk periode mana berlaku? | Acuan nominal dan validasi zakat fitrah | Tahap 4, sebelum menerapkan perhitungan atau validasi besaran. |
| 2 | Untuk zakat fitrah uang, apakah nominalnya tetap, dipilih dari ketentuan lembaga atau diisi bebas? | Cara input dan validasi nominal per transaksi | Tahap 4, sebelum membuat formulir penerimaan. |
| 3 | Kategori mustahik apa yang dipakai dan data apa yang wajib diperiksa untuk penerima individu atau kelompok? | Kategori penerima dan validasi penyaluran | Tahap 4, sebelum menetapkan skema penerima dan aturan penyaluran. |
| 5 | Apakah pembagian dan pengelolaan izin per peran Offline juga berlaku untuk tiap organisasi Online? | Izin Offline sudah ditetapkan di Bagian 7.5. Otorisasi Online harus dilakukan di server sesuai Bagian 7.3. | Sebelum menerapkan otorisasi Online pada Tahap 7. |
| 6 | Apakah Online memiliki paket berlangganan, batas jumlah pengguna atau kuota data per organisasi? | Registrasi, pembatasan penggunaan dan informasi paket | Tahap 7 sebelum menerapkan batas layanan. Landing page Tahap 2 tidak menampilkan paket atau kuota. |
| 7 | Berapa batas ukuran file impor dan bagaimana kebijakan enkripsi cadangan? | Format cadangan, validasi impor dan pemulihan | Tahap 6, sebelum menetapkan format akhir dan pemeriksaan file. |
| 8 | Apakah ketentuan identitas organisasi Offline juga dipakai untuk registrasi Online? | Identitas dan penggunaan untuk cetak Offline telah disepakati di Bagian 7.6. | Sebelum registrasi Online pada Tahap 7. |
| 9 | Apa yang boleh diatur ulang di Offline dan apakah pendaftaran dapat dibuka kembali? Apakah kebijakan retensi Offline juga berlaku untuk Online? | Retensi Offline di Bagian 7.4, hak reset di Bagian 7.5 dan registrasi di Bagian 7.6. | Pastikan cakupan reset sebelum implementasi. Konfirmasikan retensi Online sebelum migrasi D1 pada Tahap 7. |

Sampai ada keputusan baru, pertahankan aturan yang sudah disetujui. Catat jumlah orang yang ditanggung secara terpisah, pisahkan aset dan satuan dalam laporan, serta gunakan pembatalan dengan alasan dan jejak audit untuk transaksi. Jangan menetapkan aturan fikih atau kebijakan lembaga berdasarkan dugaan.

Setelah pemilik menjawab, catat keputusan di bagian yang terkait dan perbarui daftar ini agar tidak ada dua aturan yang berbeda untuk hal yang sama.

## 16. Kriteria Penerimaan Arsitektur Awal

Fondasi dianggap siap untuk pengembangan fitur jika:
- Landing, Offline, dan Online dapat dibuild sebagai target terpisah.
- **Gunakan Offline** membuka halaman awal PWA. **Gunakan Online** membuka form login di `/login` pada domain landing page tanpa memulai pendaftaran.
- Pengguna lama dapat masuk dari form tersebut. Pengguna baru dapat memilih **Daftar** di dalam form untuk membuka `/register` pada domain Online. Periksa kedua alur menggunakan alamat yang sesuai dengan lingkungan pada Bagian 3.1.
- Uji alur utama pada desktop, tablet dan HP. Pastikan kolom formulir, pesan validasi, rincian tabel dan tombol tindakan dapat diakses tanpa memotong isi halaman.
- Offline PWA dapat di-install dan app shell dapat dibuka tanpa internet setelah cache awal tersedia.
- Offline menggunakan IndexedDB dan tidak melakukan request operasional ke backend.
- Online menggunakan API dan tidak menyimpan transaksi operasional sebagai fallback IndexedDB tanpa keputusan eksplisit.
- Domain/business logic dapat diuji tanpa browser UI.
- Schema database memiliki versioning/migration.
- Setiap transaksi dan item memiliki UUID.
- Import/Export menggunakan kontrak versi yang jelas.
- Build, typecheck, dan test berjalan tanpa error.

---

**Status dokumen:** Baseline arsitektur dan kebutuhan produk.

**Catatan:** Dokumen ini merupakan spesifikasi awal, bukan pernyataan bahwa seluruh fitur telah diimplementasikan atau diuji.
