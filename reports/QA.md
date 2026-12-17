# Laporan pengujian

Pengujian lokal dilakukan pada Windows 11, Node 24.20.0, npm 11.19.0 dan Chromium melalui Playwright. Pengujian memakai database sementara agar nilai uji tidak masuk ke progres pribadi.

| Pemeriksaan | Hasil | Cakupan |
|---|---|---|
| TypeScript strict | Lulus | npm run check dan tsc sebelum build |
| Biome | Lulus | npm run lint pada src dan server.mjs menggunakan biome.json |
| Build produksi | Lulus | Vite menghasilkan dist. Ada peringatan direktif use client dari Lucide saat bundling. |
| Unit dan integrasi | 6 lulus | Struktur data, pengulangan soal, kunci Two Reading, pengelompokan bacaan, perhitungan nilai dan persistensi |
| SQLite | Lulus | integrity_check menghasilkan ok. Terdapat 840 referensi dan 2.280 opsi. Bookmark bertahan setelah proses server uji dimulai ulang. |
| Sumber PDF | Lulus | Seluruh delapan tautan PDF mengembalikan tipe application/pdf. Git tidak menunjukkan modifikasi PDF asli. |
| Navigasi | Lulus | 12 rute di 1360 × 880 dan 390 × 840 tanpa halaman kosong atau luapan horizontal |
| Tema dan sesi | Lulus | Tema gelap bertahan setelah muat ulang. Dua jawaban Structure, termasuk satu klik frasa, bertahan dan tidak menampilkan kunci selama ujian. |
| Batas waktu | Lulus | Jam browser dimajukan lebih dari 25 menit untuk memicu pengumpulan otomatis Structure, kemudian hasil diperiksa |
| Reading | Lulus | Tampilan dua panel, bookmark, jawaban, sorotan bukti pada soal Samuel Morse dan hasil |
| Suara lokal | Lulus | Tiga permintaan peran menghasilkan WAV dengan panjang berbeda. Pemutaran berjalan, dapat dijeda dan diputar ulang di latihan. |
| Ujian Listening | Lulus | Tes suara, pemutaran otomatis, penguncian transkrip dan putar ulang, termasuk sesudah muat ulang |
| Fitur pribadi | Lulus pada alur yang dicoba | Program 7 hari, checklist, penilaian satu kartu, edit pembahasan, unduh dan muat ulang JSON |
| Penanganan kesalahan | Lulus | Bentuk soal salah dan sesi tidak valid ditolak HTTP 400. Konflik revisi ditolak HTTP 409. |
| Server utama | Lulus | Halaman utama HTTP 200, 570 pertanyaan, 40 tervalidasi, 50 transkrip, riwayat awal kosong |

## Batas verifikasi

- Belum ada paket yang memenuhi syarat ujian lengkap. Pengujian mengonfirmasi kunci akses kelima paket dan indeks transisi antarbagian secara terpisah. Ujian 115 menit dari awal sampai akhir belum dijalankan.
- TTS diperiksa melalui respons WAV, kemajuan pemutaran di browser dan kontrolnya. Kualitas pengucapan melalui speaker fisik, suara Web Speech alternatif, impor MP3/WAV pribadi, dan model Translator bawaan browser belum diverifikasi secara menyeluruh.
- Tidak ada klaim validasi bahasa atas 530 soal berstatus tinjauan. Tes format tidak mengukur kebenaran isi OCR. Dialog panjang dan monolog asli belum tersedia untuk pengujian menyeluruh grup Listening.
- Ukuran mobile diuji melalui viewport Chromium di laptop. Pembaca layar, perangkat sentuh fisik, browser lain, dan pengalaman penggunaan beberapa minggu belum diuji.
- Kartu dan aktivitas belajar mengikuti sesi yang dicatat. Angka ujian diberikan dalam jumlah jawaban benar, bukan konversi resmi ke skala TOEFL.

## Tangkapan layar

[Desktop](desktop.png) · [Laptop](laptop.png) · [Ponsel](mobile.png) · [Tema gelap](dark.png) · [Reading](reading.png)

Jalankan perintah di README untuk mengulang pengujian. E2E audio memerlukan Windows dengan mesin suara yang dapat diakses, termasuk saat dijalankan oleh proses anak.