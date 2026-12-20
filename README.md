# TOEFL 600+

Master English. Reach Your Target.

Ruang belajar TOEFL dengan soal teks dan pilihan interaktif. Mode lokal di Windows 11 menggunakan SQLite tanpa login. Mode online menggunakan Supabase dengan persetujuan admin untuk setiap akun.

![Dashboard desktop](reports/desktop.png)

## Mulai di Windows

Gunakan Node.js 24 LTS dengan npm. Pengembangan dan pengujian dilakukan pada Node 24.20.0. Pastikan delapan PDF tetap berada di direktori utama dengan nama yang sama.

1. Klik dua kali **Mulai.cmd**. Saat pertama kali, pemasangan paket membutuhkan koneksi internet jika folder dependensi belum ada.
2. Tunggu build selesai. Browser akan membuka [dashboard lokal](http://127.0.0.1:6006). Biarkan jendela terminal tetap berjalan. Bila server sudah aktif, langsung buka tautan tersebut.
3. Buka **Pengaturan → Tes suara**. Nama awal Ahmat, target 600, dan 20 soal per hari dapat diubah.
4. Untuk mematikan server yang dijalankan dari terminal, tekan Ctrl+C di jendela itu. Setelah laptop dinyalakan kembali, jalankan Mulai.cmd lagi.

Alternatif lewat PowerShell dari direktori proyek pada instalasi baru

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Server hanya mendengarkan 127.0.0.1. Untuk memakai port berbeda, jalankan `$env:PORT='6010'` sebelum `npm.cmd start`, lalu buka alamat yang tercetak. Gunakan satu tab aktif agar penyuntingan tidak bertabrakan. Tidak ada proses sinkronisasi ke cloud.

## Jalur belajar pertama

- **Structure → Latihan terarah** dimulai dengan soal yang sudah diperiksa. Latihan Written Expression meminta Anda memilih bagian bergaris bawah. Buka **Simulasi TOEFL → Paket A → Uji Structure** untuk mencoba keseluruhan 40 soal dengan waktu 25 menit.
- **Tes kemampuan awal** muncul di Dashboard sampai tes selesai. Tes opsional ini memiliki sembilan soal, masing-masing tiga per bagian. Periksa suara sebelum mulai. Batas waktunya 3 menit Listening, 3 menit Structure dan 4 menit Reading. Buka evaluasi di Dashboard untuk melihat bagian yang perlu dilatih.
- **Listening** memakai 50 transkrip Paket A dan 200 naskah latihan pengganti yang disusun dari pilihan serta kunci sumber. Paket tambahan berisi 120 dialog pendek dan 20 teks bersama untuk 80 pertanyaan. Naskah baru ditandai di aplikasi. Suara dibuat secara sintetis oleh perangkat. Admin bisa mengimpor rekaman di Bank Soal.
- **Pembahasan** memuat alasan per pilihan A–D untuk 570 soal awal. Naskah dan alasan merupakan bahan belajar yang masih perlu diperiksa. Status validasi sumber tetap terpisah. Di mode online, gunakan **Laporkan soal** saat latihan atau dari pembahasan hasil. Admin meninjau dan menutup laporan di **Laporan soal**.
- **Reading** menampilkan teks di kiri dan soal di kanan pada desktop. Nomor baris mengikuti baris hasil ekstraksi. Pilih teks lalu tekan ikon stabilo untuk menandai atau menghapus tanda. Terjemahan bebas membutuhkan dukungan Translator Inggris–Indonesia di browser dan mungkin memerlukan unduhan model. Kamus kartu bawaan, terjemahan yang disimpan, dan pembahasan lokal tetap tersedia tanpa itu.
- **Bank Soal** mendukung pencarian Ctrl+K, filter, bookmark, latihan acak, penambahan dan koreksi soal. Klik teks soal untuk membukanya. Perubahan pada soal yang digunakan bersama berlaku di semua paket terkait. Level awal merupakan perkiraan berdasarkan posisi nomor di bagian masing-masing.
- **Tinjau Kesalahan** dan **Kosakata** memakai jadwal pengulangan. **Jadwal Belajar** menyusun agenda harian. Target dan tanggal ujian memengaruhi jumlah yang disarankan. Buat ulang agenda untuk menerapkan prioritas terbaru.
- Gunakan **Simpan dan keluar** lalu buka **Sesi & riwayat**. Setiap latihan menyimpan posisi, jawaban, waktu dan penandanya sendiri. Saat beralih sesi atau menutup tab, waktu ujian tetap berjalan. Filter tanggal menggunakan waktu mulai sesi yang masih berlangsung dan waktu selesai untuk hasil.
- **Target harian** menghitung jawaban pertama per soal dalam setiap sesi menurut tanggal di perangkat. Untuk progres lama yang belum memiliki waktu per jawaban, aplikasi memakai tanggal mulai sesi aktif atau tanggal selesai di riwayat.
- Buka **Catatan pribadi** saat latihan atau di pembahasan. Keluar dari kolom untuk menyimpan. Cari catatan lewat filter **Ada catatan** di Bank Soal. Filter terakhir benar dan salah mengikuti jawaban yang sudah dinilai.
- Tunggu indikator **Tersimpan** sebelum pindah perangkat. Jika gagal, cek koneksi lalu pilih **Coba lagi**. Bila ada perubahan di perangkat lain, unduh cadangan sebelum memuat ulang. Salinan yang belum tersimpan masih berada di memori tab.
- Kalimat Structure memiliki terjemahan Indonesia bawaan. Tombol terjemahan tambahan untuk pilihan dan teks menggunakan penerjemah Inggris–Indonesia dari browser jika tersedia.
- **Simulasi penuh · Latihan** tersedia di Paket B dan Practice Test One, Two, Three dengan materi tambahan. Timer berjalan 35, 25 dan 55 menit untuk 50 soal Listening, 40 Structure dan 50 Reading. Paket A hanya memiliki dialog pendek sehingga tersedia per bagian. Hasil menampilkan skor mentah, akurasi dan saran belajar. Belum ada tabel konversi resmi. Label simulasi tervalidasi hanya berlaku jika seluruh soal telah diperiksa.

## Menambah materi dan mencadangkan progres

Di Bank Soal, pilih ikon pensil. Isikan transkrip Inggris satu pembicara per baris dengan label `Woman:`, `Man:`, atau `Narrator:`. Alternatifnya, impor TXT, WAV atau MP3 per soal hingga 15 MB. Untuk Part B/C, gunakan ID grup yang sama untuk pertanyaan terkait, isi dialog bersama, dan masukkan pertanyaan masing-masing pada transkrip per soal. Dalam ujian teks bersama diputar di awal grup. Rekaman impor menggantikan seluruh suara per nomor. Penutur Windows memakai David dan Zira bila tersedia, dengan David lebih lambat untuk narator. Jika memakai suara browser, periksa ketersediaan dan pengaturan privasinya. Sebagian suara browser dapat memakai jaringan.

Periksa teks, opsi, kunci dan sumber terlebih dahulu. Isi pembahasan, terjemahan grammar atau kutipan bukti Reading sesuai kebutuhan sebelum mencentang validasi. Label kunci meragukan tetap terlihat sampai diperiksa. Jangan menjadikan skor dari soal belum terverifikasi sebagai prediksi resmi.

**Pengaturan → Unduh cadangan** menghasilkan JSON berisi progres, soal, bacaan, jadwal, audio impor, dan pengaturan. Untuk memulihkan, pilih berkas ini di Pengaturan dan baca konfirmasi. Progres diganti, soal dengan ID sama diperbarui, dan ID lokal lain dipertahankan. Berkas ekspor dari Bank Soal hanya menggabungkan soal dan bacaan. Server membatasi ukuran JSON per permintaan hingga 128 MB. Jika memasukkan banyak audio, simpan pula salinan folder data saat server berhenti. Cache WAV dapat dibuat ulang. Simpan cadangan di lokasi privat.

## Mode online dengan persetujuan admin

Mode lokal tetap menggunakan SQLite. Untuk memeriksa koneksi sebelum migrasi, salin `.env.example` menjadi `.env.local` jika berkas itu belum ada. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari menu **Connect** di proyek Supabase. Gunakan kunci berawalan `sb_publishable_`. Variabel `VITE_` dapat dibaca di browser, jadi jangan masukkan password, `sb_secret_`, atau `service_role`.

Jalankan `npm.cmd run check:supabase` untuk memeriksa URL, kunci publik, dan status pendaftaran akun melalui Supabase Auth. Pemeriksaan ini tidak mengunggah soal atau progres dan tidak menguji izin tabel.

### Memperbarui proyek Supabase yang sudah berjalan

1. Selesaikan penyimpanan di semua perangkat. Jalankan `npm.cmd run upgrade:supabase` dari folder proyek untuk menghasilkan `work/upgrade.sql`.
2. Salin seluruh isi berkas tersebut ke **SQL Editor → New query** pada proyek yang benar. Pilih **Run**. Skrip memasang tabel laporan beserta aturan akses dan menambahkan materi untuk soal yang cocok dengan data awal. Skrip mempertahankan progres pengguna. Data awal tanpa suntingan menghasilkan `listening_siap = 250`, `naskah_latihan = 200`, dan `pembahasan = 570`. Jika bank sudah diedit, periksa selisihnya di Bank Soal.
3. Setelah kode terbaru terpasang di Vercel, muat ulang aplikasi. Di **Authentication → URL Configuration** periksa URL produksi termasuk garis miring akhir di daftar alamat pengalihan. Uji **Lupa kata sandi?** menggunakan akun sendiri dan buka tautan yang diterima. Pengiriman email mengikuti konfigurasi layanan email proyek. Lihat [pemulihan kata sandi](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail) dan [pengaturan pengalihan](https://supabase.com/docs/guides/auth/redirect-urls).
4. Di **Pengaturan → Profil saya**, pilih foto JPG, PNG atau WebP maksimal 5 MB. Aplikasi memotong bagian tengah dan menyimpan JPEG 160 × 160 bersama preferensi pribadi. Nama lengkap, kampus, nama panggilan dan target disimpan saat berpindah kolom.

Untuk pembaruan pengalaman belajar, jalankan **work/learning.sql** dari perintah yang sama di **SQL Editor**. Jika pembahasan 570 soal sudah terpasang, cukup jalankan berkas ini. Skrip memperbarui log agar melanjutkan sesi tidak terhitung sebagai sesi baru dan melengkapi terjemahan Structure yang masih kosong. Periksa hasil `terjemahan_structure = 120` pada bank bawaan. Catatan, sesi dan waktu jawaban tersimpan di progres tiap pengguna tanpa tabel tambahan.

Perubahan konten berada di `data/supplement.json` dan `data/structure-id.json`. Mode lokal menggabungkannya saat membuka bank soal. Perintah untuk instalasi baru di bawah sudah menyertakannya.

### Menetapkan satu admin dan memindahkan data

1. Di Supabase, aktifkan **Allow new users to sign up** dan **Confirm email**. Di **Authentication → Users**, buat akun sendiri menggunakan **Add user → Create new user**. Pilih **Auto Confirm User** hanya untuk email milik sendiri. Salin UID akun tersebut.
2. Pasang dependensi lewat `npm.cmd ci` jika diperlukan. Jalankan `npm.cmd run prepare:supabase -- UID_ADMIN EMAIL_ADMIN` dengan mengganti kedua nilai sesuai akun tadi. Email opsional membantu memeriksa kecocokan UID dengan akun pilihan. Perintah ini membuat `work/setup.sql` dari templat `supabase/setup.sql` dan salinan data SQLite saat ini. Jika SQLite belum ada, data awal berasal dari `data/seed.json`. Tinjau berkas privat itu sebelum mengunggahnya. Jangan bagikan isinya atau memasukkannya ke Git.
3. Buka **SQL Editor → New query** pada proyek Supabase yang sesuai. Jalankan seluruh isi **work/setup.sql** sebagai pemilik database. Skrip memeriksa UID serta konfirmasi email, membuat aturan akses dan menyimpan bank soal bersama. Data pribadi dari SQLite hanya dimasukkan untuk UID admin. Menjalankan ulang dengan UID yang sama mempertahankan bank soal dan progres yang sudah ada di server. SQLite tetap terpisah setelah migrasi.
4. Di Vercel, impor repositori privat dan tambahkan dua variabel `VITE_` di atas. `vercel.json` menjalankan `npm run build:online` dan memublikasikan `dist-online`. Gunakan URL produksi sebagai **Site URL** dan izinkan URL tersebut dengan akhiran `/` di **Authentication → URL Configuration**. Lihat [panduan redirect](https://supabase.com/docs/guides/auth/redirect-urls).
5. Sebelum menerima pendaftar di luar tim, siapkan [layanan SMTP untuk email konfirmasi](https://supabase.com/docs/guides/auth/auth-smtp). Uji dengan email lain dari awal hingga persetujuan. Pastikan repositori dan akses ke materi sesuai izin pemilik materi.

### Dashboard admin dan log aktivitas

Untuk instalasi baru, jalankan langkah ini setelah `work/setup.sql`. Untuk proyek yang sudah online, cukup jalankan isi [supabase/admin.sql](supabase/admin.sql) di SQL Editor sebagai pemilik database. Tunggu hasil **Dashboard admin siap** sebelum menerbitkan kode aplikasi. Skrip bisa dijalankan ulang. Skrip tidak mengganti admin, soal atau progres.

- Menu **Dashboard admin** muncul khusus untuk pemilik. Angka pelajar tidak termasuk akun admin. Pelajar aktif dihitung sekali per hari WIB saat masuk, membuka ruang belajar, atau memulai maupun menyelesaikan sesi. Klik batang grafik untuk melihat semua peristiwa di tanggal itu.
- Menu **Log aktivitas** memuat 20 baris per halaman. Filter email mencakup pelaku dan akun yang terdampak. Tanggal awal dan akhir dihitung penuh dalam WIB. Klik **Perbarui** untuk mengambil data terbaru.
- Log mencatat perubahan keputusan, perubahan bank soal dan awal atau akhir sesi lewat pemicu database. Hanya keputusan terakhir dari tiap akun yang tersedia sebelum pemasangan log. Pendaftaran diambil dari akun yang ada. Masuk dan keluar mengikuti [data audit Auth di Postgres](https://supabase.com/docs/guides/auth/audit-logs). Tanpa data audit tersebut, hanya waktu masuk terakhir dari profil yang tersedia. Riwayat yang lebih lama bisa berubah saat Supabase menghapus data audit.
- Aktivitas membuka halaman dan kendala dilaporkan oleh browser jika koneksi memungkinkan. Jenis perangkat adalah perkiraan. Laporan membuka halaman dibatasi satu kali per jenis perangkat, akun dan hari WIB. Kendala memuat, menyimpan dan memutar audio dibatasi satu kali per kategori, perangkat dan jam. Gunakan sebagai petunjuk saat membantu pengguna.
- Log aplikasi menyimpan referensi akun dan kategori kejadian tanpa isi soal, jawaban, kata sandi, token, alamat IP atau teks error mentah. Email dibaca dari akun saat laporan dibuka. Log aplikasi tersimpan di skema privat sampai dibersihkan oleh pemilik database.

### Mengelola akses

Untuk memperbarui instalasi lama yang menonaktifkan tombol **Setujui** sebelum verifikasi, jalankan isi [supabase/approval.sql](supabase/approval.sql) di SQL Editor. Hasilnya **Persetujuan admin siap**. Skrip ini tidak menyetujui akun atau mengubah status verifikasi. Instalasi baru sudah menggunakan aturan ini melalui templat setup.

Admin dapat menyetujui pendaftar sebelum atau sesudah verifikasi. Tab **Disetujui** menunjukkan keputusan admin. Akses belajar tetap memerlukan email yang terverifikasi. Setelah pemilik akun membuka tautan verifikasi, ia dapat masuk tanpa menunggu persetujuan kedua. Jika tautan hilang, coba masuk dengan email dan kata sandi yang benar lalu pilih **Kirim ulang email verifikasi**. Untuk alamat di luar tim, pastikan layanan pengiriman email telah dikonfigurasi.

Masuk sebagai admin dan buka **Persetujuan akun**. Setujui atau tolak permintaan, atau cabut akses dari daftar **Disetujui**. Pendaftar tanpa keputusan berstatus menunggu. Hanya admin yang boleh melihat daftar akun dan mengubah soal. Tabel menggunakan Row Level Security. Setiap akun yang disetujui hanya dapat mengakses progresnya sendiri. Jangan menambahkan skema `toefl_private` ke daftar skema yang diekspos Data API.

Pencabutan berlaku pada permintaan data berikutnya. Halaman aktif memeriksa ulang status setiap menit dan saat tab kembali terlihat. Materi yang sudah diunduh tidak dapat ditarik kembali. Saat berganti perangkat, muat ulang halaman agar progres terbaru terbaca. Selesaikan penyimpanan sebelum membuka sesi di perangkat lain untuk menghindari konflik revisi.

Mode online menggunakan suara browser untuk transkrip dan memutar audio yang sudah diimpor. Soal yang belum memiliki transkrip atau audio tetap belum dapat diputar. PDF dan cache suara Windows tetap di laptop.

Untuk menguji build online, jalankan `npm.cmd run build:online` lalu `npm.cmd run e2e:online`. Tes browser memakai respons simulasi. `npm.cmd test` menjalankan uji kebijakan akses dengan PostgreSQL lokal melalui PGlite.

## Arsitektur

- React, TypeScript, Vite, Lucide dan font lokal. Kode tampilan berada di `src/`. Logika latihan dan penilaian ada di `model.ts`, penyimpanan di `store.ts`, pemutar di `audio.tsx`, dan alur ujian di `session.tsx`.
- `server.mjs` menjalankan HTTP lokal dan SQLite bawaan Node. Database `data/study.sqlite` dibuat pada pembukaan pertama dari `data/seed.json`. Migrasi memakai PRAGMA user_version. Seed tidak menimpa penyuntingan di database yang sudah ada.
- Tabel questions menyimpan soal, kunci, sumber, transkrip, audio impor dan pembahasan. View sources dan options menyediakan penelusuran terpisah. Paket ditentukan oleh sumber dan nomor soal. Bacaan disimpan di passages, WAV sintesis di speech, sedangkan records memuat sesi, riwayat, dan preferensi sebagai dokumen JSON. Penyimpanan memakai transaksi dan pemeriksaan revisi.
- PDF, bank soal dan lampiran merupakan materi pribadi. Jangan mengunggahnya ke repositori publik. Database pengguna, folder work, hasil build, serta dependensi diabaikan Git.

## Pengujian dan pemeliharaan

```powershell
npm.cmd run lint
npm.cmd run check
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run e2e
npm.cmd run preview
```

Perintah preview membuat ulang tangkapan layar. Pengujian memakai server dan database terpisah. Untuk mengulang OCR gunakan Python dengan PyMuPDF, Pillow, NumPy dan pengenal bahasa Inggris Windows. Dari direktori utama buat folder work kosong, jalankan `python tools/render.py`, `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File tools/ocr.ps1`, lalu `python tools/normalize.py`. Periksa diff pada seed dan jalankan tes sebelum memakainya. Urutan nama PDF, koordinat dan koreksi khusus hanya berlaku pada delapan sumber awal. OCR tidak dibutuhkan untuk membuka website.

Lihat [audit bank soal](reports/EXTRACTION.md), [hasil pengujian](reports/QA.md) dan [catatan pekerjaan](TASKS.md).
