import type { Chapter } from "./chapterTypes.ts";

/** Chapter 2 (Sedang): the key is given but no table; count the shift on a bare alphabet strip. */
export const CHAPTER_2: Chapter = {
  name: "Hitung Geser",
  difficulty: "sedang",
  blurb: "Tabelnya hilang. Kuncinya masih ada, jadi hitung sendiri gesernya di jalur alfabet.",
  tools: { showKey: true, aid: "strip", frequency: false, lives: 0 },
  levels: [
    {
      title: "Tanpa Tabel",
      plain: "HALO DUNIA",
      keys: [2],
      fact: "Program Hello, World! jadi tradisi programmer pemula sejak buku bahasa C terbit tahun 1978.",
      learn: "Tanpa tabel pun kamu bisa: dari huruf sandi, mundur sejauh kunci. Tabel cuma hasil hitungan yang sama.",
      coach: [
        { title: "Tabelnya hilang!", text: "Kuncinya masih ada. Sekarang kamu yang menghitung.", focus: "key" },
        { title: "Jalur alfabet", text: "Ketuk huruf sandi di jalur, lalu tekan ◀ sebanyak kunci. Di situ huruf aslinya.", focus: "strip" },
      ],
    },
    {
      title: "Enkripsi",
      plain: "ENKRIPSI",
      keys: [5],
      fact: "Enkripsi mengubah data jadi acak supaya hanya pemilik kunci yang bisa membacanya.",
      learn: "Mendekripsi adalah kebalikan mengenkripsi: geser yang sama, arah yang berlawanan.",
    },
    {
      title: "Geser Mundur",
      plain: "FIREWALL",
      keys: [25],
      fact: "Firewall menyaring lalu lintas jaringan yang masuk dan keluar berdasarkan aturan keamanan.",
      learn: "Kunci −1 berarti setiap huruf digeser mundur 1. Untuk membacanya, kamu justru maju 1.",
    },
    {
      title: "Arah Terpendek",
      plain: "JARINGAN",
      keys: [22],
      fact: "Internet berawal dari ARPANET, jaringan empat komputer di Amerika pada tahun 1969.",
      learn: "Geser 22 maju sama dengan 4 mundur, karena alfabet melingkar 26 huruf. Pilih arah yang lebih pendek.",
    },
    {
      title: "ROT13",
      plain: "RAHASIA",
      keys: [13],
      fact: "ROT13 dulu dipakai di forum internet untuk menyembunyikan bocoran film. Geser 13 dua kali kembali ke awal!",
      learn: "Dengan 26 huruf, geser 13 adalah titik terjauh: maju atau mundur sama-sama 13 langkah.",
    },
    {
      title: "Laporan Agen",
      plain: "LAPOR KOMANDAN",
      keys: [9],
      fact: "Mesin Enigma Jerman dipecahkan antara lain karena pesannya sering diawali kata yang bisa ditebak, seperti laporan cuaca.",
      learn: "Pesan panjang tetap cepat dibuka: huruf yang berulang hanya perlu kamu hitung sekali.",
    },
    {
      title: "Awas!",
      plain: "AWAS PHISHING",
      keys: [20],
      fact: "Phishing menipu korban lewat pesan palsu yang meniru bank atau sekolah agar mereka menyerahkan kata sandi.",
      learn: "Kunci −6 lebih mudah dihitung daripada +20. Arahnya berbalik, jaraknya lebih pendek.",
    },
    {
      title: "Kode Sekali Pakai",
      plain: "KODE OTP RAHASIA",
      keys: [11],
      fact: "OTP (kata sandi sekali pakai) hanya berlaku beberapa menit. Jangan pernah membagikannya ke siapa pun.",
      learn: "Siapa pun yang tahu kuncinya bisa membaca pesan. Itu sebabnya kunci harus dirahasiakan, bukan caranya.",
    },
  ],
};
