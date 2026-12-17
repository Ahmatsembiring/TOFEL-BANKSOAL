# Audit PDF dan bank soal

Delapan PDF sumber berjumlah 158 halaman. Semua tetap sama dengan berkas pada commit awal. Antarmuka menggunakan teks. Nomor halaman di bawah mengacu pada urutan halaman PDF mulai dari 1.

| Sumber | Halaman | Posisi soal | Isi |
|---|---:|---:|---|
| LISTENING.pdf | 13 | 50 | Dialog, pertanyaan narator dan pilihan |
| STRUCTURE AND WRITEN.pdf | 6 | 40 | Structure dan Written Expression dari Practice Test Two |
| READING.pdf | 12 | 50 | 5 bacaan, soal, kunci pada halaman 12 |
| PAKET A FIX.pdf | 31 | 140 | Listening 1–13, Structure 14–19, Reading 20–31 |
| PAKET B FIX.pdf | 23 | 140 | Listening 1–6, Structure 7–12, Reading 13–23 |
| Practice Test One_ Periode Ketiga.pdf | 25 | 140 | Kunci pada halaman 25 |
| Practice Test Two_Periode Kedua.pdf | 24 | 140 | Kunci pada halaman 24 |
| Practice Test Three.pdf | 24 | 140 | Kunci pada halaman 24 |

Lima paket mengandung 700 posisi. Ketiga PDF per bagian menyumbang 140 rujukan tambahan. Terdapat 570 ID soal unik, 130 pengulangan dalam paket, dan 270 pengulangan bila PDF per bagian ikut dihitung. Deduplikasi mengikuti kesamaan halaman dan isi latihan, termasuk versi dengan anotasi berbeda. Kemiripan makna lintas sumber belum diaudit menyeluruh.

| Bagian | Unik | Tersedia untuk latihan | Divalidasi penuh | Perlu tinjauan |
|---|---:|---:|---:|---:|
| Listening | 250 | 50 | 0 | 250 |
| Structure & Written Expression | 120 | 120 | 40 | 80 |
| Reading | 200 | 200 | 0 | 200 |
| Total | 570 | 370 | 40 | 530 |

Seluruh entri memiliki empat pilihan teks dan huruf kunci. Kelengkapan struktur tidak membuktikan bahwa setiap huruf, ejaan, atau batas pilihan benar. Sebanyak 200 entri dari kolom perlu tinjauan memerlukan audio atau transkrip tambahan. Ketiga soal Listening Paket A bernomor 4, 23 dan 25 memiliki penanda khusus karena sorotan PDF dapat bertentangan dengan makna dialog. Nilai mentah bagian tersebut tetap mengikuti kunci yang tersimpan. Angka pada laporan mencerminkan seed awal.

## Asal data dan pemeriksaan

1. Teks dialog berasal dari LISTENING.pdf. Paket A diperiksa terhadap ketiga versi per bagian. Audio asli tidak ditemukan. TTS menggunakan isi transkrip yang tersedia. Seluruh 50 dialog pada paket ini merupakan percakapan pendek.
2. PyMuPDF merender halaman di folder kerja sementara. OCR Windows menghasilkan token beserta posisi. Pengelompokan kolom dan baris memisahkan pilihan dan bacaan. Pembacaan OCR dapat berubah menurut versi Windows. Halaman hasil render tidak dikirim sebagai soal ke browser.
3. Kunci latihan One/Two/Three dan Reading Paket A disalin dari lembar kunci. Listening A menggunakan sorotan, Listening B memakai posisi tanda merah. Structure Paket A dan B merujuk pada Practice Test Two. Reading Paket B merujuk pada Practice Test One. Sumber tiap pertanyaan tercantum di bank soal.
4. Sebanyak 75 soal Written Expression menggunakan teks garis bawah yang dicocokkan dengan PDF. Tersedia koreksi frasa. Sebanyak 45 soal lainnya berupa kalimat rumpang. Keempat puluh soal dari bagian Structure Practice Test Two diperiksa terhadap isi, kunci dan penjelasan.
5. Dua puluh bacaan digunakan bersama untuk 200 soal Reading. Kesalahan OCR pada nama, tahun, serta pemisahan beberapa opsi telah dikoreksi. Baris teks yang ditunjukkan berdasarkan nomor dalam pertanyaan hanyalah konteks. Bukti spesifik membutuhkan kutipan yang diperiksa.
6. Instruksi bahasa Inggris untuk enam jenis pengerjaan diekstrak dari Practice Test Two halaman 1, 4, 5, 7, 10 dan 13. Instruksi ringkas pada antarmuka telah disesuaikan dengan cara menjawab di layar.
7. Terjemahan dialog, materi, contoh, tips, daftar kosakata dan pembahasan dalam bahasa Indonesia adalah tambahan pembelajaran. Terdapat 90 catatan khusus dalam seed serta 3 catatan tambahan di lessons.ts. Soal lainnya menggunakan bantuan per topik, konteks bacaan atau koreksi frasa. Pembahasan individual dan bukti untuk seluruh bank belum lengkap.

Untuk memperbaiki hasil, gunakan Bank Soal, pilih filter Perlu ditinjau atau Kunci meragukan, buka halaman sumber, lalu edit dan simpan. Periksa keterkaitan semua soal bila mengubah bacaan bersama.