import type { Screen } from "../app.ts";
import { ALPHABET, encrypt } from "../core/caesar.ts";
import { MAX_STARS, MISTAKE_BUDGET } from "../core/level.ts";
import { ICONS, el, iconButton, starRow } from "./dom.ts";
import { escapeTo } from "./keys.ts";

const DEMO_KEY = 3;
const DEMO_LETTERS = 6;
/** The table demo leaves this column as "?", as later Mudah levels do. */
const DEMO_BLANK = 4;

function shiftPicture(): HTMLElement {
  const plain = ALPHABET.slice(0, DEMO_LETTERS);
  const row = (letters: string, kind: string): HTMLElement => el("div", { class: `demo-alpha ${kind}` }, [...letters].map((char) => el("span", { text: char })));
  return el("div", { class: "demo-shift" }, [row(plain, "plain"), el("span", { class: "demo-arrow", text: `geser +${DEMO_KEY}` }), row(encrypt(plain, [DEMO_KEY]), "cipher")]);
}

/** A short Mudah table: plain letters over their cipher letters, one left as "?". */
function tablePicture(): HTMLElement {
  const plain = ALPHABET.slice(0, DEMO_LETTERS);
  const columns = [...plain].map((char, i) =>
    el("span", { class: `table-col${i === DEMO_BLANK ? " blank" : ""}` }, [el("span", { class: "table-plain", text: char }), el("span", { class: "table-cipher", text: i === DEMO_BLANK ? "?" : encrypt(char, [DEMO_KEY]) })]),
  );
  return el("div", { class: "cipher-table demo-table" }, [el("div", { class: "table-row" }, columns)]);
}

/** Counting back on the strip: from cipher D, three steps back lands on A. */
function stripPicture(): HTMLElement {
  const kinds: Record<number, string> = { 0: " marker", [DEMO_KEY]: " start" };
  const cells = [...ALPHABET.slice(0, DEMO_LETTERS)].map((char, i) => el("span", { class: `strip-cell${kinds[i] ?? ""}`, text: char }));
  return el("div", { class: "demo-strip" }, [el("div", { class: "strip-row" }, cells), el("span", { class: "demo-arrow", text: `D, mundur ${DEMO_KEY} langkah: A` })]);
}

function tiles(pairs: readonly [string, string][], twoWheels = false): HTMLElement {
  return el(
    "div",
    { class: `demo-tiles message${twoWheels ? " wheels-2" : ""}` },
    pairs.map(([cipher, plain], i) =>
      el("span", { class: `tile static wheel-${twoWheels ? i % 2 : 0}${plain ? " filled" : ""}` }, [el("span", { class: "tile-cipher", text: cipher }), el("span", { class: "tile-slot", text: plain })]),
    ),
  );
}

function frequencyPicture(): HTMLElement {
  const bars: [string, number][] = [
    ["J", 6],
    ["M", 2],
    ["C", 2],
    ["U", 1],
  ];
  return el(
    "div",
    { class: "demo-freq" },
    bars.map(([letter, count]) => el("span", { class: "demo-bar", attrs: { style: `--h:${(count / 6) * 100}%` } }, [el("i"), el("b", { text: letter })])),
  );
}

interface Lesson {
  readonly title: string;
  readonly text: string;
  readonly picture: () => HTMLElement;
}

const LESSONS: readonly Lesson[] = [
  { title: "Sandi geser", text: "Setiap huruf digeser sejauh kunci. Kunci +3: A jadi D, B jadi E.", picture: shiftPicture },
  {
    title: "Isi kotaknya",
    text: "Ketuk kotak di bawah huruf sandi, lalu ketik huruf aslinya. Benar? Semua huruf sandi yang sama ikut terisi.",
    picture: () => tiles([["K", "H"], ["D", "A"], ["O", ""], ["R", ""], ["D", "A"]]),
  },
  { title: "Mudah: tabel sandi", text: "Bab 1, 8 level. Kunci dan tabel diberikan. Cari huruf sandi di baris bawah; aslinya di atasnya. Kotak ? harus kamu hitung.", picture: tablePicture },
  { title: "Sedang: hitung sendiri", text: "Bab 2–3, 16 level. Tanpa tabel: mundur sejauh kunci. Di Bab 3 kuncinya rahasia: hitung dari huruf bocoran.", picture: stripPicture },
  { title: "Sulit: hitung huruf", text: "Bab 4, 8 level. Tanpa kunci, 3 nyawa. A paling sering di bahasa Indonesia: huruf sandi terbanyak kemungkinan besar A.", picture: frequencyPicture },
  {
    title: "Dua kunci",
    text: "Di akhir Sulit, huruf bergaris biru dan merah muda punya kunci sendiri. Pecahkan satu per satu.",
    picture: () => tiles([["K", "H"], ["I", "A"], ["O", "L"], ["W", "O"]], true),
  },
];

function scoringCard(): HTMLElement {
  const rows = [
    { stars: 3, text: "Tanpa kesalahan, tanpa petunjuk" },
    { stars: 2, text: `Paling banyak ${MISTAKE_BUDGET} kesalahan` },
    { stars: 1, text: "Pesan terbuka" },
  ];
  return el("article", { class: "lesson" }, [
    el("span", { class: "lesson-number", text: String(LESSONS.length + 1) }),
    el("h3", { text: "Jangan asal tebak" }),
    el("p", { text: "Huruf salah = 1 kesalahan. Petunjuk membuka satu huruf, tapi juga dihitung 1 kesalahan." }),
    el("ul", { class: "score-list" }, rows.map((row) => el("li", {}, [starRow(row.stars, MAX_STARS, "stars small"), el("span", { text: row.text })]))),
    el("p", { class: "muted", text: "Keyboard: A–Z mengisi, ⌫ menghapus, ← → pindah kotak, 1 petunjuk, 2 ulang atau lewati, Esc kembali." }),
  ]);
}

function lessonCard(lesson: Lesson, number: number): HTMLElement {
  return el("article", { class: "lesson" }, [el("span", { class: "lesson-number", text: String(number) }), el("h3", { text: lesson.title }), el("p", { text: lesson.text }), lesson.picture()]);
}

export const howToScreen: Screen = (app, root) => {
  const replayTutorial = (): void => {
    app.progress.forgetCoaches();
    app.go({ name: "play", index: 0 });
  };
  root.append(
    el("main", { class: "screen howto" }, [
      el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Cara Main" })]), el("span")]),
      el("div", { class: "lessons" }, [...LESSONS.map((lesson, i) => lessonCard(lesson, i + 1)), scoringCard()]),
      el("div", { class: "howto-cta" }, [el("button", { class: "btn primary", attrs: { type: "button" }, html: ICONS.play, on: { click: replayTutorial } }, ["Main tutorial"])]),
    ]),
  );
  return escapeTo(app, { name: "home" });
};
