import type { Chapter } from "./chapterTypes.ts";

/** Chapter 3: the key is hidden, but a letter or a word of the message has leaked (a crib). */
export const CHAPTER_3: Chapter = {
  name: "Huruf Bocoran",
  difficulty: "sedang",
  blurb: "Kuncinya rahasia. Tapi ada huruf asli yang bocor: hitung jaraknya ke huruf sandinya, itulah kuncinya.",
  tools: { showKey: false, aid: "strip", frequency: false, lives: 0 },
  levels: [
    {
      title: "Satu Huruf",
      plain: "ALGORITMA",
      keys: [7],
      cribs: [{ at: 0, text: "A" }],
      fact: "Kata algoritma berasal dari nama ilmuwan Persia abad ke-9, Al-Khwarizmi.",
      learn: "Tahu sebagian isi pesan (disebut crib) bisa membuka kuncinya. Untuk sandi Caesar, satu huruf saja cukup!",
      coach: [
        { title: "Kunci rahasia", text: "Kuncinya disembunyikan. Tapi satu huruf asli sudah bocor.", focus: "key" },
        { title: "Hitung jaraknya", text: "Dari A ke huruf sandinya, berapa langkah maju? Itulah kuncinya.", focus: "strip" },
      ],
    },
    {
      title: "Ekor Pesan",
      plain: "BASIS DATA KAMPUS",
      keys: [17],
      cribs: [{ at: 16, text: "S" }],
      fact: "Basis data menyimpan data dalam tabel yang rapi, misalnya data siswa di sekolahmu.",
      learn: "Crib tidak harus di awal. Huruf mana pun yang kamu tahu bisa dipakai.",
    },
    {
      title: "Kata Pembuka",
      plain: "JAGA KATA SANDI",
      keys: [15],
      cribs: [{ at: 0, text: "JAGA" }],
      fact: "Banyak kebocoran data terjadi karena kata sandi lemah atau dipakai di banyak akun sekaligus.",
      learn: "Kata yang bisa ditebak, seperti salam atau nama, memberi penyerang crib gratis.",
    },
    {
      title: "Apa Kabar",
      plain: "APA KABAR KAWAN",
      keys: [4],
      cribs: [{ at: 6, text: "B" }],
      fact: "Pesan WhatsApp memakai enkripsi end-to-end: hanya kamu dan lawan bicaramu yang bisa membacanya.",
      learn: "Satu pasangan huruf sandi dan huruf asli sudah menunjukkan geserannya. Semua huruf lain ikut terbuka.",
    },
    {
      title: "Tautan Asing",
      plain: "JANGAN KLIK TAUTAN ASING",
      keys: [23],
      cribs: [{ at: 7, text: "KLIK" }],
      fact: "Tautan palsu sering memakai alamat mirip aslinya, misalnya huruf l diganti angka 1.",
      learn: "Crib di tengah pesan juga bisa. Cukup satu huruf yang pasti benar.",
    },
    {
      title: "Cadangan",
      plain: "BACKUP DATA SETIAP HARI",
      keys: [12],
      cribs: [{ at: 19, text: "HARI" }],
      fact: "Aturan cadangan 3-2-1: tiga salinan, di dua media berbeda, satu disimpan di tempat lain.",
      learn: "Format pesan yang selalu sama memberi penyerang crib gratis. Pola tetap itu berbahaya.",
    },
    {
      title: "Pembaruan",
      plain: "TIAP PAGI SAYA PERBARUI APLIKASI",
      keys: [10],
      cribs: [{ at: 10, text: "SAYA" }],
      fact: "Pembaruan aplikasi sering menambal celah keamanan, jadi jangan ditunda-tunda.",
      learn: "Kunci yang sama dipakai untuk seluruh pesan. Satu kata bocor, semua kata terbuka.",
    },
    {
      title: "Mesin Belajar",
      plain: "KECERDASAN BUATAN BELAJAR DARI DATA",
      keys: [14],
      cribs: [{ at: 11, text: "B" }],
      fact: "Kecerdasan buatan belajar dari contoh data, mirip kamu belajar dari latihan soal.",
      learn: "Sandi yang kuat harus tahan walau sebagian isinya diketahui. Sandi Caesar jebol hanya dengan satu huruf.",
    },
  ],
};
