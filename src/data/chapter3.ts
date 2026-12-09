import type { Chapter } from "./chapterTypes.ts";

/** Chapter 3: no crib; count the cipher letters, the tallest bar is probably an A. */
export const CHAPTER_3: Chapter = {
  name: "Hitung Huruf",
  blurb: "Tak ada petunjuk lagi. Tapi di bahasa Indonesia, huruf A paling sering muncul. Hitung huruf sandinya!",
  tools: { showKey: false, guess: true, frequency: true },
  levels: [
    {
      title: "Batang Tertinggi",
      plain: "DATA ADALAH ASET",
      keys: [9],
      fact: "Data sering disebut minyak baru, karena perusahaan memakainya untuk mengambil keputusan.",
      learn: "Analisis frekuensi: huruf tersering di sandi kemungkinan besar huruf tersering di bahasa aslinya.",
      coach: [
        { title: "Hitung huruf", text: "Grafik ini menghitung setiap huruf sandi di pesan.", focus: "freq" },
        { title: "Rahasia bahasa", text: "Di bahasa Indonesia, A adalah huruf paling sering.", focus: "freq" },
        { title: "Batang tertinggi", text: "Ketuk huruf J, batang yang paling tinggi.", focus: "freq", wait: { kind: "select", letter: "J" } },
        { title: "Tebak: A", text: "Huruf tersering kemungkinan besar A. Ketuk A.", focus: "pad", wait: { kind: "guess", letter: "A" } },
      ],
    },
    {
      title: "Jaga Sandi",
      plain: "JAGA KATA SANDI",
      keys: [15],
      fact: "Banyak kebocoran data terjadi karena kata sandi lemah atau dipakai di banyak akun sekaligus.",
      learn: "Kamu tidak mencoba 25 kunci. Kamu menebak dengan cerdas dari pola bahasa.",
    },
    {
      title: "Apa Kabar",
      plain: "APA KABAR KAWAN",
      keys: [4],
      fact: "Pesan WhatsApp memakai enkripsi end-to-end: hanya kamu dan lawan bicaramu yang bisa membacanya.",
      learn: "Sandi Caesar tidak menyembunyikan pola: huruf yang sering tetap sering, hanya namanya yang berganti.",
    },
    {
      title: "Algoritma",
      plain: "ALGORITMA",
      keys: [21],
      fact: "Kata algoritma berasal dari nama ilmuwan Persia abad ke-9, Al-Khwarizmi.",
      learn: "Pesan pendek pun bisa dibaca dari dua A. Tapi makin pendek pesannya, makin gampang tebakan meleset.",
    },
    {
      title: "Basis Data",
      plain: "BASIS DATA KAMPUS",
      keys: [17],
      fact: "Basis data menyimpan data dalam tabel yang rapi, misalnya data siswa di sekolahmu.",
      learn: "Huruf S juga sering, tapi A tetap juara. Lihat batang paling tinggi, bukan yang kedua.",
    },
    {
      title: "Tautan Asing",
      plain: "JANGAN KLIK TAUTAN ASING",
      keys: [23],
      fact: "Tautan palsu sering memakai alamat mirip aslinya, misalnya huruf l diganti angka 1.",
      learn: "Pesan yang lebih panjang membuat grafik frekuensinya lebih jelas, jadi tebakanmu makin yakin.",
    },
    {
      title: "Cadangan",
      plain: "BACKUP DATA SETIAP HARI",
      keys: [12],
      fact: "Aturan cadangan 3-2-1: tiga salinan, di dua media berbeda, satu disimpan di tempat lain.",
      learn: "Cara ini bekerja untuk bahasa apa pun. Di bahasa Inggris, huruf tersering adalah E.",
    },
    {
      title: "Mesin Belajar",
      plain: "KECERDASAN BUATAN BELAJAR DARI DATA",
      keys: [14],
      fact: "Kecerdasan buatan belajar dari contoh data, mirip kamu belajar dari latihan soal.",
      learn: "Komputer bisa menghitung frekuensi dalam sekejap, jadi sandi Caesar pecah dalam hitungan milidetik.",
    },
  ],
};
