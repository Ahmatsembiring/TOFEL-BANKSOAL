export const grammar = [
  [
    "Cari subjek dan kata kerja utama. Sisihkan keterangan dan klausa tambahan, lalu periksa apakah masih tersisa satu predikat lengkap.",
    "The result of the experiments surprised us.",
  ],
  [
    "Cocokkan kata kerja dengan inti subjek. Abaikan nomina dalam frasa preposisi yang menyela.",
    "The list of books is on the desk.",
  ],
  [
    "Tentukan fungsi bagian yang kosong. Nomina menamai, verba menyatakan tindakan, adjektiva menjelaskan nomina, dan adverbia menerangkan tindakan.",
    "The careful student reads carefully.",
  ],
  [
    "Setelah each gunakan bentuk tunggal. Many dan several membutuhkan nomina jamak yang dapat dihitung.",
    "Each student answered several questions.",
  ],
  [
    "Cari penanda nomina seperti artikel, penentu jumlah, atau adjektiva. Bedakan nama orang, benda, dan konsep.",
    "The discovery surprised the researchers.",
  ],
  [
    "Tentukan acuan kata ganti dan samakan jumlahnya. Hindari subjek ganda.",
    "The researchers published their findings.",
  ],
  [
    "Adjektiva mendeskripsikan nomina. Letakkan sebelum nomina atau setelah linking verb.",
    "The new approach seems useful.",
  ],
  [
    "Adverbia dapat memodifikasi kata kerja, adjektiva, atau adverbia lain. Perhatikan letak kata frekuensi.",
    "She rarely arrives late.",
  ],
  [
    "Cari penanda waktu. Peristiwa yang selesai pada tahun tertentu memakai simple past. Gunakan perfect untuk menghubungkan dua titik waktu.",
    "The bridge opened in 1937.",
  ],
  [
    "Jika subjek menerima tindakan, pilih bentuk be sesuai waktu dan jumlah subjek, lalu tambahkan past participle.",
    "The papers were graded yesterday.",
  ],
  [
    "Bandingkan bentuk di kedua sisi and, or, serta not only … but also. Samakan jenis kata dan pola frasa.",
    "They enjoy reading and writing.",
  ],
  [
    "Setelah preposisi gunakan gerund. Periksa verba sebelumnya untuk memutuskan antara gerund dan to + kata kerja dasar.",
    "We plan to study after finishing dinner.",
  ],
  [
    "Gunakan present participle untuk peran aktif dan past participle untuk peran pasif atau hasil.",
    "The falling leaves covered the parked car.",
  ],
  [
    "Cari nomina yang dijelaskan oleh klausa. Gunakan who untuk orang, which untuk benda, dan whose untuk kepemilikan.",
    "I met a student whose essay won.",
  ],
  [
    "Pastikan ada subjek dan predikat setelah penghubung waktu atau sebab seperti when dan because.",
    "We left when the bell rang.",
  ],
  [
    "Klausa nomina dapat menjadi subjek atau objek. Pertahankan urutan pernyataan dalam pertanyaan tidak langsung.",
    "I know where she lives.",
  ],
  [
    "Jika klausa relatif dipendekkan, sisakan participle dan periksa hubungan aktif atau pasifnya.",
    "The bridge built in May is open.",
  ],
  [
    "Untuk membandingkan dua hal cari bentuk comparative dan than. Untuk satu dari kelompok besar gunakan superlative.",
    "This is the largest lake in the region.",
  ],
  [
    "Periksa apakah pembuka negatif mengharuskan kata bantu mendahului subjek.",
    "Never have I seen such a crowd.",
  ],
  [
    "Kenali pasangan verba dan preposisi. Setelah preposisi cari nomina atau gerund.",
    "The result depends on the sample.",
  ],
  [
    "Periksa apakah penghubung diikuti klausa atau frasa. Because diikuti klausa, sedangkan because of diikuti frasa nomina.",
    "It closed because of the storm.",
  ],
  [
    "Gunakan a atau an menurut bunyi awal nomina tunggal. Gunakan the untuk rujukan yang sudah tertentu.",
    "A university opened an office.",
  ],
  [
    "Tentukan kelas kata yang dibutuhkan sebelum memilih bentuk dari keluarga kata yang sama.",
    "The discovery was scientifically significant.",
  ],
];
export const lessons: Record<string, string[]> = {
  "Short Conversations": [
    "Baca pilihan dan dengarkan terutama respons kedua. Cari parafrasa, penyangkalan atau saran tersirat.",
    "“The shop is closed.” “We can return tomorrow.” → They plan to come back.",
  ],
  "Longer Conversations": [
    "Catat masalah, tujuan pembicara, dan keputusan akhir. Pertanyaan berikutnya bisa merujuk detail yang berbeda dalam dialog yang sama.",
    "A student asks about enrollment. Note the deadline, office and required form.",
  ],
  "Short Talks": [
    "Kenali topik dari pembuka. Catat urutan peristiwa serta kata penanda sebab dan akibat.",
    "First … As a result … Finally …",
  ],
  "Main Idea": [
    "Ringkas tiap paragraf. Pilih gagasan yang mencakup semua paragraf tanpa terlalu luas.",
    "A passage about two careers needs an answer covering both.",
  ],
  Topic: [
    "Cari kata atau konsep yang diulang sepanjang bacaan.",
    "Several paragraphs discuss water loss → evaporation.",
  ],
  "Stated Detail": [
    "Temukan kata kunci, lalu baca satu kalimat sebelum dan sesudahnya. Cocokkan parafrasanya.",
    "The meeting began at noon → It started at twelve.",
  ],
  "Unstated Detail": [
    "Tandai NOT atau EXCEPT, lalu coret tiga opsi yang didukung teks.",
    "Which fact is NOT mentioned?",
  ],
  Vocabulary: [
    "Ganti kata yang ditanyakan dengan tiap pilihan dan cek apakah makna kalimat bertahan.",
    "Rarely means seldom.",
  ],
  Inference: [
    "Pisahkan yang tersirat dari dugaan pribadi. Cari dua fakta yang membatasi kesimpulan.",
    "The road was blocked, so the bus turned around → It changed course.",
  ],
  Reference: [
    "Telusuri kata ganti ke belakang dan cocokkan jumlah serta maknanya.",
    "I bought books and read them. “Them” refers to books.",
  ],
  "Author’s Purpose": [
    "Lihat fungsi teks atau contoh. Apakah penulis menjelaskan proses, membandingkan, atau membujuk?",
    "The author lists examples to illustrate a claim.",
  ],
  Tone: [
    "Cari kata evaluatif dan bedakan sikap penulis dari pendapat yang dikutip.",
    "“Unfortunately” may signal disappointment.",
  ],
  Organization: [
    "Identifikasi pola waktu, perbandingan, atau masalah dan solusi.",
    "Unlike, similarly, however → comparison.",
  ],
  Location: [
    "Cari sinonim kata kunci dan periksa nomor baris yang mencakup seluruh detail.",
    "Where does the author describe the process?",
  ],
};
export const notes: Record<string, string[]> = {
  AL1: [
    "“By noon” berarti paling lambat tengah hari. “Graded” memparafrasakan “corrected”. A menggeser waktu ke sore, B membahas jadwal ujian, dan C membahas pengumpulan.",
    "Ujian akan selesai dinilai paling lambat tengah hari.",
  ],
  AL2: [
    "“Last month” sepadan dengan “one month ago”. A membahas pengajuan, B masa berlaku, dan C kedatangan orang.",
    "Pria itu yakin visanya tiba bulan lalu.",
  ],
  AL3: [
    "“Outlined the course requirements” menjelaskan tugas yang harus dipenuhi mahasiswa. B dan D menafsirkan outline secara harfiah, sedangkan C mengganti subjek.",
    "Dosen menjabarkan persyaratan mata kuliah.",
  ],
  AL4: [
    "Periksa kembali sorotan pada PDF. “He’s looked better” biasanya menyiratkan bahwa kondisinya sekarang kurang baik. Kunci yang ditandai di PDF patut diragukan.",
    "Ia pernah tampak lebih sehat.",
  ],
  TwoS1: [
    "“Provoked” adalah predikat utama dan “strong opposition” objeknya. Subjek harus berupa frasa nomina. “The passage of the Stamp Act” memenuhi pola ini. A dan B menambahkan “was” sehingga ada dua predikat tanpa penghubung. C diawali preposisi sehingga tidak dapat berfungsi sebagai subjek.",
    "Pengesahan Stamp Act pada tahun 1765 memicu penentangan kuat di kalangan kolonis Amerika.",
  ],
  TwoS2: [
    "Juneau adalah subjek, replaced adalah predikat, dan Sitka adalah objek. “As the capital of” menjelaskan peran yang digantikan. A dan C menyisipkan was tanpa penghubung. D tidak menyatakan hubungan Alaska dengan ibu kotanya.",
    "Pada 1905, Juneau menggantikan Sitka sebagai ibu kota Alaska.",
  ],
  TwoS3: [
    "“Were first viewed” adalah predikat pasif jamak. B menyediakan subjek jamak. A sudah mempunyai predikat, sedangkan inti subjek C dan D adalah Jupiter yang tunggal.",
    "Empat bulan Jupiter pertama kali diamati melalui teleskop oleh Galileo.",
  ],
  OneS1: [
    "Inti subjek “sport” tunggal. “By the Federal Aviation Administration” menandai pelaku. Gunakan is + regulated. A menambah objek it, sedangkan C dan D membuat klausa relatif tanpa predikat utama.",
    "Olahraga layang gantung diatur oleh FAA.",
  ],
  TwoS16: [
    "“A milky” membutuhkan nomina sebagai inti frasa. Substantial adalah adjektiva. Ganti dengan substance. Made from menyatakan bahan, milky sudah menerangkan bahan, dan trees of menyatakan kelompok pohon.",
    "Karet lateks dibuat dari zat mirip susu pada tanaman dan pohon keluarga sapodila.",
  ],
  TwoR1: [
    "Kalimat pertama menyatakan adanya dua bidang keberhasilan. Paragraf awal membahas seni, paragraf kedua telegraf. A dan C hanya mencakup satu bidang, sedangkan B menggabungkannya dengan hubungan yang tidak dinyatakan.",
    "Topik utama bacaan adalah beragam keberhasilan Samuel Morse.",
    "he achieved fame and success",
  ],
  TwoR2: [
    "“Rarely” menyatakan frekuensi rendah. Never berarti tidak pernah, usually biasanya, dan sometimes kadang-kadang. Seldom paling dekat artinya.",
    "Jarang sekali seseorang mencapai keberhasilan seperti itu.",
    "rarely accomplished",
  ],
};
export function rule(topic: string, topics: string[]) {
  return (
    lessons[topic] ||
    grammar[topics.indexOf(topic)] || ["Periksa kembali kalimat dan pilihan terhadap dokumen sumber.", ""]
  );
}
export const deck = [
  [
    "acclaim",
    "pujian luas",
    "praise",
    "criticism",
    "The scientist earned international acclaim.",
    "Akademik",
  ],
  ["rarely", "jarang", "seldom", "often", "The river rarely freezes.", "Akademik"],
  ["endeavor", "usaha", "effort", "inaction", "Learning a language is a lifelong endeavor.", "Akademik"],
  ["shortage", "kekurangan", "scarcity", "surplus", "A shortage of funds delayed the project.", "Akademik"],
  ["allocate", "mengalokasikan", "assign", "withhold", "Allocate time for review.", "Akademik"],
  ["requirements", "persyaratan", "conditions", "exemptions", "Read the course requirements.", "Akademik"],
  ["proximity", "kedekatan", "nearness", "distance", "The proximity of the library helps.", "Akademik"],
  ["diminish", "berkurang", "decrease", "increase", "The noise began to diminish.", "Akademik"],
  [
    "figure out",
    "memecahkan atau memahami",
    "solve",
    "misunderstand",
    "Can you figure out the pattern?",
    "Phrasal verb",
  ],
  ["drop off", "mengantar", "give a ride", "pick up", "I can drop you off at the station.", "Phrasal verb"],
  ["out of the way", "di luar rute", "off route", "on the way", "The museum is out of the way.", "Idiom"],
  ["make it", "berhasil tiba", "manage", "fail", "She made it to class on time.", "Idiom"],
].map(([word, meaning, syn, ant, example, kind]) => ({
  word,
  meaning,
  syn,
  ant,
  example,
  kind,
  due: 0,
  stage: 0,
}));
