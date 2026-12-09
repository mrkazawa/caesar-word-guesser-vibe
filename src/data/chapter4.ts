import type { Chapter } from "./chapterTypes.ts";

/** Chapter 4: two wheels taking turns (a two-letter Vigenère key). */
export const CHAPTER_4: Chapter = {
  name: "Kunci Ganda",
  blurb: "Dua roda bergantian: huruf ke-1, 3, 5… pakai roda biru, huruf ke-2, 4, 6… pakai roda merah muda.",
  tools: { showKey: false, guess: true, frequency: true },
  levels: [
    {
      title: "Dua Roda",
      plain: "HALO TEMAN",
      keys: [3, 8],
      cribs: [{ at: 0, text: "HALO" }],
      fact: "Sandi Vigenère, yang memakai beberapa geseran bergantian, dijuluki sandi tak terpecahkan selama hampir 300 tahun.",
      learn: "Dua kunci berarti 26 × 26 = 676 kemungkinan. Tapi tiap roda tetap sandi Caesar biasa, jadi bisa dipecahkan satu per satu.",
      coach: [
        { title: "Dua roda!", text: "Huruf bergaris biru pakai roda 1. Garis merah muda pakai roda 2.", focus: "message" },
        { title: "Roda 1", text: "Pesan ini diawali HALO. Ketuk huruf sandi pertama, K.", focus: "message", wait: { kind: "select", letter: "K" } },
        { title: "Tebak aslinya", text: "K aslinya H. Ketuk H.", focus: "pad", wait: { kind: "guess", letter: "H" } },
        { title: "Roda 2", text: "Huruf kedua, I, pakai roda 2. Ketuk I.", focus: "message", wait: { kind: "select", letter: "I" } },
        { title: "Tebak lagi", text: "I aslinya A. Ketuk A.", focus: "pad", wait: { kind: "guess", letter: "A" } },
      ],
    },
    {
      title: "Dua Langkah",
      plain: "VERIFIKASI DUA LANGKAH",
      keys: [5, 20],
      cribs: [{ at: 11, text: "DUA" }],
      fact: "Verifikasi dua langkah meminta dua bukti: kata sandi yang kamu tahu dan kode di ponsel yang kamu pegang.",
      learn: "Crib di tengah pesan juga bisa. Tiap huruf crib membuka roda yang dipakainya.",
    },
    {
      title: "Sandi WiFi",
      plain: "SANDI WIFI RUMAH",
      keys: [9, 2],
      cribs: [{ at: 6, text: "WIFI" }],
      fact: "WiFi rumah memakai enkripsi WPA2 atau WPA3 supaya tetangga tak bisa mengintip datamu.",
      learn: "Satu crib bisa membuka dua roda sekaligus, asal hurufnya jatuh di kedua roda.",
    },
    {
      title: "Hitung per Roda",
      plain: "ADA APA DENGAN DATA KITA",
      keys: [4, 17],
      fact: "Aplikasi gratis sering dibayar dengan datamu, misalnya untuk memilih iklan yang kamu lihat.",
      learn: "Hitung huruf per roda: yang biru sendiri, yang merah muda sendiri. Tiap kelompok tetap punya A terbanyak.",
      coach: [
        { title: "Dua grafik", text: "Tanpa crib, hitung huruf per roda. Biru di kiri, merah muda di kanan.", focus: "freq" },
        { title: "Tebak dua kali", text: "Batang tertinggi tiap roda kemungkinan A. Tebak satu per roda!", focus: "freq" },
      ],
    },
    {
      title: "Agen Rahasia",
      plain: "SALAM DARI AGEN RAHASIA",
      keys: [11, 6],
      fact: "Charles Babbage memecahkan sandi Vigenère sekitar tahun 1854 dengan menghitung huruf per posisi kunci, persis caramu.",
      learn: "Memisahkan huruf per posisi kunci mengubah satu sandi sulit jadi beberapa sandi Caesar yang mudah.",
    },
    {
      title: "Pembaruan",
      plain: "TIAP PAGI SAYA PERBARUI APLIKASI",
      keys: [7, 22],
      cribs: [{ at: 31, text: "I" }],
      fact: "Pembaruan aplikasi sering menambal celah keamanan, jadi jangan ditunda-tunda.",
      learn: "Di roda merah muda, A bukan yang terbanyak. Gabungkan frekuensi dengan crib, dan jangan percaya satu cara saja.",
    },
    {
      title: "Diawasi",
      plain: "JARINGAN KAMPUS SEDANG DIAWASI",
      keys: [19, 10],
      fact: "Admin jaringan memakai alat pemantau untuk mendeteksi lalu lintas mencurigakan, seperti serangan malware.",
      learn: "Kunci lebih panjang membuat tiap kelompok huruf lebih pendek, jadi pola frekuensinya makin samar.",
    },
    {
      title: "Ujian Akhir",
      plain: "JANGAN BAGIKAN KATA SANDIMU KEPADA SIAPAPUN",
      keys: [23, 14],
      fact: "Bank dan admin asli tidak pernah meminta kata sandimu. Yang meminta hampir pasti penipu.",
      learn: "Sandi modern seperti AES memakai kunci 128 bit: kemungkinannya lebih banyak dari butir pasir di Bumi, jadi tak bisa dicoba satu per satu.",
    },
  ],
};
