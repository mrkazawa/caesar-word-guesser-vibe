import type { Chapter } from "./chapterTypes.ts";

/** Chapter 2: the key is secret, but part of the message is known (a crib). */
export const CHAPTER_2: Chapter = {
  name: "Tebak Satu Huruf",
  blurb: "Kuncinya rahasia, tapi kamu tahu sebagian isi pesan. Tebak satu huruf, dan roda langsung pas.",
  tools: { showKey: false, guess: true, frequency: false },
  levels: [
    {
      title: "Salam Pembuka",
      plain: "HALO DUNIA",
      keys: [7],
      cribs: [{ at: 0, text: "HALO" }],
      fact: "Program Hello, World! jadi tradisi programmer pemula sejak buku bahasa C terbit tahun 1978.",
      learn: "Tahu sebagian isi pesan (disebut crib) bisa membuka kuncinya. Untuk sandi Caesar, satu huruf saja cukup!",
      coach: [
        { title: "Kuncinya rahasia", text: "Tapi pesan ini pasti diawali HALO. Huruf emas = yang sudah kamu tahu.", focus: "crib" },
        { title: "Pilih satu huruf", text: "Ketuk huruf sandi pertama, O.", focus: "message", wait: { kind: "select", letter: "O" } },
        { title: "Tebak aslinya", text: "Huruf itu aslinya H. Ketuk H.", focus: "pad", wait: { kind: "guess", letter: "H" } },
      ],
    },
    {
      title: "Server",
      plain: "SERVER",
      keys: [10],
      cribs: [{ at: 0, text: "S" }],
      fact: "Server adalah komputer yang melayani komputer lain, misalnya saat kamu membuka sebuah situs web.",
      learn: "Satu pasangan huruf sandi dan huruf asli sudah menunjukkan geserannya. Semua huruf lain ikut terbuka.",
    },
    {
      title: "Ekor Pesan",
      plain: "VIRUS",
      keys: [16],
      cribs: [{ at: 4, text: "S" }],
      fact: "Virus PC pertama yang menyebar luas, Brain, dibuat di Pakistan tahun 1986.",
      learn: "Crib tidak harus di awal. Huruf mana pun yang kamu tahu bisa dipakai.",
    },
    {
      title: "Enkripsi",
      plain: "ENKRIPSI",
      keys: [11],
      cribs: [{ at: 2, text: "K" }],
      fact: "Enkripsi mengubah data jadi acak supaya hanya pemilik kunci yang bisa membacanya.",
      learn: "Enkripsi + kunci = pesan aman. Tapi kalau penyerang tahu satu huruf saja, sandi Caesar langsung jebol.",
    },
    {
      title: "Laporan Agen",
      plain: "LAPOR KOMANDAN",
      keys: [20],
      cribs: [{ at: 0, text: "LAPOR" }],
      fact: "Mesin Enigma Jerman dipecahkan antara lain karena pesannya sering diawali kata yang bisa ditebak, seperti laporan cuaca.",
      learn: "Format pesan yang selalu sama memberi penyerang crib gratis. Pola tetap itu berbahaya.",
    },
    {
      title: "Tembok Api",
      plain: "FIREWALL",
      keys: [6],
      cribs: [{ at: 4, text: "WALL" }],
      fact: "Firewall menyaring lalu lintas jaringan yang masuk dan keluar berdasarkan aturan keamanan.",
      learn: "Kamu tidak perlu tahu seluruh pesan. Cukup satu huruf yang pasti benar.",
    },
    {
      title: "Awas!",
      plain: "AWAS PHISHING",
      keys: [12],
      cribs: [{ at: 0, text: "AWAS" }],
      fact: "Phishing menipu korban lewat pesan palsu yang meniru bank atau sekolah agar mereka menyerahkan kata sandi.",
      learn: "Kata yang sering muncul (seperti AWAS atau HALO) adalah tebakan pertama yang bagus untuk crib.",
    },
    {
      title: "Kode Sekali Pakai",
      plain: "KODE OTP RAHASIA",
      keys: [24],
      cribs: [{ at: 5, text: "OTP" }],
      fact: "OTP (kata sandi sekali pakai) hanya berlaku beberapa menit. Jangan pernah membagikannya ke siapa pun.",
      learn: "Cukup satu bagian kecil yang tertebak, seluruh pesan terbuka. Sandi yang kuat harus tahan walau sebagian isinya diketahui.",
    },
  ],
};
