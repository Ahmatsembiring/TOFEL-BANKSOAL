# TOEFL 600+

Master English. Reach Your Target.

Ruang belajar lokal untuk satu orang di Windows 11. Semua soal tampil sebagai teks dan pilihan interaktif. PDF hanya dibuka dari tautan sumber. Aplikasi tidak memerlukan akun atau kunci API.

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
- **Listening** menyediakan 50 dialog pendek bersuara dari transkrip Paket A. Buka transkrip dan pilih Terjemahkan untuk melihat makna dialog. Untuk 200 soal lainnya, rekaman atau transkrip belum tersedia. Isi materi lewat ikon pensil di **Bank Soal**. Rekaman yang dibuat adalah sintesis suara.
- **Reading** menampilkan teks di kiri dan soal di kanan pada desktop. Nomor baris mengikuti baris hasil ekstraksi. Pilih teks lalu tekan ikon stabilo untuk menandai atau menghapus tanda. Terjemahan bebas membutuhkan dukungan Translator Inggris–Indonesia di browser dan mungkin memerlukan unduhan model. Kamus kartu bawaan, terjemahan yang disimpan, dan pembahasan lokal tetap tersedia tanpa itu.
- **Bank Soal** mendukung pencarian Ctrl+K, filter, bookmark, latihan acak, penambahan dan koreksi soal. Klik teks soal untuk membukanya. Perubahan pada soal yang digunakan bersama berlaku di semua paket terkait. Level awal merupakan perkiraan berdasarkan posisi nomor di bagian masing-masing.
- **Tinjau Kesalahan** dan **Kosakata** memakai jadwal pengulangan. **Jadwal Belajar** menyusun agenda harian. Target dan tanggal ujian memengaruhi jumlah yang disarankan. Buat ulang agenda untuk menerapkan prioritas terbaru.
- Satu sesi bisa berjalan pada satu waktu. Selesaikan sesi agar hasil masuk riwayat. Gunakan tombol keluar untuk menyimpan posisi. Timer ujian mengikuti jam sistem dan terus berjalan walaupun tab ditutup. Batas waktu diperiksa lagi saat sesi dibuka.
- **Ujian penuh terkunci untuk kelima paket awal** karena syarat kelengkapan dan validasi belum terpenuhi. Uji bagian tersedia untuk 40 soal Structure dan 50 Reading di setiap paket serta 50 dialog Paket A. Aplikasi melaporkan nilai mentah dan persentase. Tidak ada tabel konversi terverifikasi pada dokumen ini.

## Menambah materi dan mencadangkan progres

Di Bank Soal, pilih ikon pensil. Isikan transkrip Inggris satu pembicara per baris dengan label `Woman:`, `Man:`, atau `Narrator:`. Alternatifnya, impor TXT, WAV atau MP3 per soal hingga 15 MB. Untuk Part B/C, gunakan ID grup yang sama untuk pertanyaan terkait, isi dialog bersama, dan masukkan pertanyaan masing-masing pada transkrip per soal. Dalam ujian teks bersama diputar di awal grup. Rekaman impor menggantikan seluruh suara per nomor. Penutur Windows memakai David dan Zira bila tersedia, dengan David lebih lambat untuk narator. Jika memakai suara browser, periksa ketersediaan dan pengaturan privasinya. Sebagian suara browser dapat memakai jaringan.

Periksa teks, opsi, kunci dan sumber terlebih dahulu. Isi pembahasan, terjemahan grammar atau kutipan bukti Reading sesuai kebutuhan sebelum mencentang validasi. Label kunci meragukan tetap terlihat sampai diperiksa. Jangan menjadikan skor dari soal belum terverifikasi sebagai prediksi resmi.

**Pengaturan → Unduh cadangan** menghasilkan JSON berisi progres, soal, bacaan, jadwal, audio impor, dan pengaturan. Untuk memulihkan, pilih berkas ini di Pengaturan dan baca konfirmasi. Progres diganti, soal dengan ID sama diperbarui, dan ID lokal lain dipertahankan. Berkas ekspor dari Bank Soal hanya menggabungkan soal dan bacaan. Server membatasi ukuran JSON per permintaan hingga 128 MB. Jika memasukkan banyak audio, simpan pula salinan folder data saat server berhenti. Cache WAV dapat dibuat ulang. Simpan cadangan di lokasi privat.

## Persiapan koneksi Supabase

Mode lokal tetap menggunakan SQLite. Untuk memeriksa koneksi sebelum migrasi, salin `.env.example` menjadi `.env.local` jika berkas itu belum ada. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari menu **Connect** di proyek Supabase. Gunakan kunci berawalan `sb_publishable_`. Variabel `VITE_` dapat dibaca di browser, jadi jangan masukkan password, `sb_secret_`, atau `service_role`.

Jalankan `npm.cmd run check:supabase` untuk memeriksa URL, kunci publik, dan status pendaftaran akun melalui Supabase Auth. Pemeriksaan ini tidak mengunggah soal atau progres dan tidak menguji izin tabel.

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
