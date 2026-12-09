import type { Chapter } from "./chapterTypes.ts";

/** Chapter 4 (Sulit): no key and no aid, only the letter counts; three wrong letters end the round. */
export const CHAPTER_4: Chapter = {
  name: "Analisis Frekuensi",
  difficulty: "sulit",
  blurb: "Tanpa kunci, tanpa jalur, dan hanya 3 nyawa. Di bahasa Indonesia, A paling sering muncul: hitung huruf sandinya!",
  tools: { showKey: false, aid: "none", frequency: true, lives: 3 },
  levels: [
    {
      title: "Batang Tertinggi",
      plain: "DATA ADALAH ASET",
      keys: [9],
      fact: "Data sering disebut minyak baru, karena perusahaan memakainya untuk mengambil keputusan.",
      learn: "Analisis frekuensi: huruf tersering di sandi kemungkinan besar huruf tersering di bahasa aslinya.",
      coach: [
        { title: "Mode sulit", text: "Tak ada kunci, tak ada jalur. Kamu cuma punya 3 nyawa.", focus: "hud" },
        { title: "Hitung huruf", text: "Di bahasa Indonesia, A paling sering. Batang tertinggi kemungkinan besar A.", focus: "freq" },
      ],
    },
    {
      title: "Ada Apa",
      plain: "ADA APA DENGAN DATA KITA",
      keys: [18],
      fact: "Aplikasi gratis sering dibayar dengan datamu, misalnya untuk memilih iklan yang kamu lihat.",
      learn: "Begitu A ketemu, kuncinya ketemu: hitung jarak A ke huruf sandinya, lalu pakai untuk semua huruf.",
    },
    {
      title: "Agen Rahasia",
      plain: "SALAM DARI AGEN RAHASIA",
      keys: [21],
      fact: "Al-Kindi, ilmuwan Arab abad ke-9, menulis cara memecahkan sandi dengan menghitung huruf: analisis frekuensi pertama yang tercatat.",
      learn: "Sandi Caesar tidak menyembunyikan pola: huruf yang sering tetap sering, hanya namanya yang berganti.",
    },
    {
      title: "Diawasi",
      plain: "JARINGAN KAMPUS SEDANG DIAWASI",
      keys: [16],
      fact: "Admin jaringan memakai alat pemantau untuk mendeteksi lalu lintas mencurigakan, seperti serangan malware.",
      learn: "Pesan yang lebih panjang membuat grafik frekuensinya lebih jelas, jadi tebakanmu makin yakin.",
    },
    {
      title: "Data Sekolah",
      plain: "MARI KITA AMANKAN DATA SEKOLAH",
      keys: [3],
      fact: "Indonesia punya Undang-Undang Pelindungan Data Pribadi sejak 2022. Data siswa termasuk yang dilindungi.",
      learn: "Cara ini bekerja untuk bahasa apa pun. Di bahasa Inggris, huruf tersering adalah E.",
    },
    {
      title: "Ujian Akhir",
      plain: "JANGAN BAGIKAN KATA SANDIMU KEPADA SIAPAPUN",
      keys: [19],
      fact: "Bank dan admin asli tidak pernah meminta kata sandimu. Yang meminta hampir pasti penipu.",
      learn: "Komputer bisa menghitung frekuensi dalam sekejap, jadi sandi Caesar pecah dalam hitungan milidetik.",
    },
    {
      title: "Dua Kunci",
      plain: "HALO TEMAN",
      keys: [3, 8],
      cribs: [{ at: 0, text: "HALO" }],
      fact: "Sandi Vigenère, yang memakai beberapa geseran bergantian, dijuluki sandi tak terpecahkan selama hampir 300 tahun.",
      learn: "Dua kunci berarti 26 × 26 = 676 kemungkinan. Tapi tiap kunci tetap sandi Caesar biasa, jadi bisa dipecahkan satu per satu.",
      coach: [
        { title: "Dua kunci!", text: "Huruf bergaris biru pakai kunci 1. Garis merah muda pakai kunci 2.", focus: "message" },
        { title: "Satu per satu", text: "HALO membuka keduanya: H dan L di biru, A dan O di merah muda.", focus: "key" },
      ],
    },
    {
      title: "Dua Langkah",
      plain: "VERIFIKASI DUA LANGKAH",
      keys: [5, 12],
      cribs: [{ at: 11, text: "DUA" }],
      fact: "Verifikasi dua langkah meminta dua bukti: kata sandi yang kamu tahu dan kode di ponsel yang kamu pegang.",
      learn: "Memisahkan huruf per kunci mengubah satu sandi sulit jadi beberapa sandi Caesar yang mudah.",
    },
  ],
};
