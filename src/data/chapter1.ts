import type { Chapter } from "./chapterTypes.ts";

/** Chapter 1 (Mudah): the key and the full table are given; read each letter off it. */
export const CHAPTER_1: Chapter = {
  name: "Tabel Sandi",
  difficulty: "mudah",
  blurb: "Kunci dan tabel sandi sudah ada. Cari huruf sandi di baris bawah, lalu ketik huruf aslinya.",
  tools: { showKey: true, aid: "table", frequency: false, lives: 0 },
  levels: [
    {
      title: "Pesan Pertama",
      plain: "DATA",
      keys: [1],
      fact: "Kata data berasal dari bahasa Latin datum, artinya sesuatu yang diberikan.",
      learn: "Sandi Caesar menggeser setiap huruf sejauh kunci. Kunci +1 membuat D jadi E, jadi untuk membacanya kamu mundur 1.",
      coach: [
        { title: "Pesan rahasia!", text: "Huruf atas adalah sandi. Kotak di bawahnya untuk huruf aslinya.", focus: "message" },
        { title: "Tabel sandi", text: "Cari huruf sandi di baris Sandi. Huruf aslinya ada tepat di atasnya.", focus: "table" },
        { title: "Pilih kotak", text: "Ketuk kotak di bawah huruf B.", focus: "message", wait: { kind: "select", letter: "B" } },
        { title: "Ketik hurufnya", text: "Di tabel, B ada di bawah A. Ketik A.", focus: "keyboard", wait: { kind: "guess", letter: "A" } },
        { title: "Lihat!", text: "Semua B ikut terisi A. Sekarang isi sisanya sendiri!", focus: "message" },
      ],
    },
    {
      title: "Kunci Caesar",
      plain: "HALO",
      keys: [3],
      fact: "Julius Caesar memakai geseran 3 untuk surat rahasianya, lebih dari 2.000 tahun lalu.",
      learn: "Kunci adalah rahasia bersama pengirim dan penerima. Kalau kuncinya tahu, membuka pesan jadi gampang.",
      coach: [
        { title: "Awas salah", text: "Huruf salah = 1 kesalahan. Tanpa kesalahan, kamu dapat ★★★.", focus: "hud" },
        { title: "Petunjuk", text: "Buntu? Petunjuk membuka satu huruf, tapi dihitung 1 kesalahan.", focus: "hint" },
      ],
    },
    {
      title: "Sandi",
      plain: "SANDI",
      keys: [2],
      fact: "Kata sandi komputer pertama dipakai di kampus MIT tahun 1961, untuk berbagi satu komputer besar.",
      learn: "Satu angka kunci menggeser semua huruf sekaligus. Itu sebabnya satu kunci cukup untuk seluruh pesan.",
    },
    {
      title: "Kode",
      plain: "KODE",
      keys: [4],
      fact: "Ada Lovelace menulis program komputer pertama tahun 1843, untuk mesin hitung yang belum pernah selesai dibuat.",
      learn: "Mengenkripsi = geser maju sejauh kunci. Mendekripsi = geser mundur sejauh kunci yang sama.",
    },
    {
      title: "Kotak Kosong",
      plain: "AMAN",
      keys: [5],
      blanks: ["N"],
      fact: "Gembok di kolom alamat browser (https) berarti datamu diacak selama perjalanan.",
      learn: "Tabel bolong? Hitung sendiri: mundur 5 dari huruf sandinya. Tabel hanya alat bantu, kuncinya yang penting.",
    },
    {
      title: "Server",
      plain: "SERVER",
      keys: [6],
      blanks: ["V", "R"],
      fact: "Server adalah komputer yang melayani komputer lain, misalnya saat kamu membuka sebuah situs web.",
      learn: "Huruf yang sama selalu jadi sandi yang sama. Begitu satu E terbuka, semua E ikut terbuka.",
    },
    {
      title: "Virus",
      plain: "VIRUS",
      keys: [8],
      blanks: ["I", "U", "S"],
      fact: "Virus PC pertama yang menyebar luas, Brain, dibuat di Pakistan tahun 1986.",
      learn: "Alfabet itu melingkar: mundur dari A sampai ke Z. Ingat itu saat menghitung huruf di awal alfabet.",
    },
    {
      title: "Dua Kata",
      plain: "KATA SANDI KUAT",
      keys: [7],
      blanks: ["K", "S", "U"],
      fact: "Kata sandi kuat itu panjang. Frasa empat kata acak jauh lebih sulit ditebak daripada P@ssw0rd.",
      learn: "Spasi tidak ikut digeser, jadi panjang tiap kata tetap kelihatan. Itu salah satu kelemahan sandi sederhana.",
    },
  ],
};
