import type { Chapter } from "./chapterTypes.ts";

/** Chapter 1: the key is printed; turn the wheel that far. */
export const CHAPTER_1: Chapter = {
  name: "Geser Alfabet",
  blurb: "Setiap huruf digeser sejauh kunci. Putar roda sejauh kunci, dan pesannya terbaca.",
  tools: { showKey: true, guess: false, frequency: false },
  levels: [
    {
      title: "Pesan Pertama",
      plain: "DATA",
      keys: [1],
      fact: "Kata data berasal dari bahasa Latin datum, artinya sesuatu yang diberikan.",
      learn: "Sandi Caesar menggeser setiap huruf sejauh kunci. Kunci 1 membuat D jadi E, jadi untuk membacanya kamu geser balik 1.",
      coach: [
        { title: "Pesan rahasia!", text: "Baris atas: huruf sandi. Baris bawah: hasil bacaanmu.", focus: "message" },
        { title: "Kuncinya 1", text: "Setiap huruf sudah digeser 1. D jadi E, A jadi B.", focus: "key" },
        { title: "Putar rodanya", text: "Tekan +1 sekali, lalu lihat hurufnya berubah.", focus: "turn", wait: { kind: "shift", shift: 1 } },
      ],
    },
    {
      title: "Kunci Caesar",
      plain: "HALO",
      keys: [3],
      fact: "Julius Caesar memakai geseran 3 untuk surat rahasianya, lebih dari 2.000 tahun lalu.",
      learn: "Kunci adalah rahasia bersama pengirim dan penerima. Kalau kuncinya tahu, membuka pesan jadi gampang.",
      coach: [
        { title: "Hitung langkahmu", text: "Setiap putaran = 1 langkah. Capai par untuk ★★★.", focus: "hud" },
        { title: "Kunci 3", text: "Tekan +1 tiga kali. Roda dalam ikut berputar.", focus: "turn", wait: { kind: "shift", shift: 3 } },
      ],
    },
    {
      title: "Sandi",
      plain: "SANDI",
      keys: [2],
      fact: "Kata sandi komputer pertama dipakai di kampus MIT tahun 1961, untuk berbagi satu komputer besar.",
      learn: "Roda menggeser semua huruf sekaligus. Itu sebabnya satu angka kunci cukup untuk seluruh pesan.",
    },
    {
      title: "Kode",
      plain: "KODE",
      keys: [4],
      fact: "Ada Lovelace menulis program komputer pertama tahun 1843, untuk mesin hitung yang belum pernah selesai dibuat.",
      learn: "Mengenkripsi = geser maju sejauh kunci. Mendekripsi = geser mundur sejauh kunci yang sama.",
    },
    {
      title: "Geser Mundur",
      plain: "AMAN",
      keys: [25],
      fact: "Gembok di kolom alamat browser (https) berarti datamu diacak selama perjalanan.",
      learn: "Alfabet itu melingkar. Geser 25 ke depan sama dengan geser 1 ke belakang, jadi −1 sekali sudah cukup.",
    },
    {
      title: "Arah Terpendek",
      plain: "JARINGAN",
      keys: [22],
      fact: "Internet berawal dari ARPANET, jaringan empat komputer di Amerika pada tahun 1969.",
      learn: "Kunci 22 = 4 langkah mundur. Memilih arah terpendek itu cara berpikir algoritma: hemat langkah.",
    },
    {
      title: "ROT13",
      plain: "RAHASIA",
      keys: [13],
      fact: "ROT13 dulu dipakai di forum internet untuk menyembunyikan bocoran film. Geser 13 dua kali kembali ke awal!",
      learn: "Dengan 26 huruf, geser 13 adalah titik terjauh: ke kiri atau ke kanan sama-sama 13 langkah.",
    },
    {
      title: "Dua Kata",
      plain: "KATA SANDI KUAT",
      keys: [19],
      fact: "Kata sandi kuat itu panjang. Frasa empat kata acak jauh lebih sulit ditebak daripada P@ssw0rd.",
      learn: "Spasi tidak ikut digeser, jadi panjang tiap kata tetap kelihatan. Itu salah satu kelemahan sandi sederhana.",
    },
  ],
};
