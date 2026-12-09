import type { Screen } from "../app.ts";
import { ALPHABET, encrypt } from "../core/caesar.ts";
import { HINT_COST, MAX_STARS, NEAR_PAR_MOVES } from "../core/level.ts";
import { ICONS, el, iconButton, starRow } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { WheelView } from "./wheel.ts";

const DEMO_KEY = 3;
const DEMO_LETTERS = 6;

function shiftPicture(): HTMLElement {
  const plain = ALPHABET.slice(0, DEMO_LETTERS);
  const row = (letters: string, kind: string): HTMLElement => el("div", { class: `demo-alpha ${kind}` }, [...letters].map((char) => el("span", { text: char })));
  return el("div", { class: "demo-shift" }, [row(plain, "plain"), el("span", { class: "demo-arrow", text: `geser +${DEMO_KEY}` }), row(encrypt(plain, [DEMO_KEY]), "cipher")]);
}

function wheelPicture(): HTMLElement {
  const wheel = new WheelView(() => undefined);
  wheel.update({ shift: DEMO_KEY, wheel: 0, used: new Set(["K", "D", "O", "R"]), selected: "K", solved: false });
  wheel.root.classList.add("demo-wheel");
  return wheel.root;
}

function tiles(pairs: readonly [string, string][], twoWheels = false): HTMLElement {
  return el(
    "div",
    { class: `demo-tiles message${twoWheels ? " wheels-2" : ""}` },
    pairs.map(([cipher, plain], i) => el("span", { class: `tile static wheel-${twoWheels ? i % 2 : 0}` }, [el("span", { class: "tile-cipher", text: cipher }), el("span", { class: "tile-plain", text: plain })])),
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
  { title: "Sandi geser", text: "Setiap huruf digeser sejauh kunci. Kunci 3: A jadi D, B jadi E.", picture: shiftPicture },
  { title: "Putar roda", text: "Huruf sandi di cincin dalam, huruf asli di luar. Putar dengan −1/+1, panah, atau geser jarimu.", picture: wheelPicture },
  {
    title: "Tebak satu huruf",
    text: "Tahu satu huruf asli? Ketuk huruf sandinya, pilih huruf aslinya. Roda langsung pas!",
    picture: () => tiles([["O", "H"], ["H", "A"], ["S", "L"], ["V", "O"]]),
  },
  { title: "Hitung huruf", text: "A paling sering di bahasa Indonesia. Huruf sandi terbanyak kemungkinan besar A.", picture: frequencyPicture },
  {
    title: "Dua roda",
    text: "Di Bab 4, huruf biru dan merah muda punya roda sendiri. Pecahkan satu per satu.",
    picture: () => tiles([["K", "H"], ["I", "A"], ["O", "L"], ["W", "O"]], true),
  },
];

function scoringCard(): HTMLElement {
  const rows = [
    { stars: 3, text: "Langkahmu sama dengan par" },
    { stars: 2, text: `Paling banyak ${NEAR_PAR_MOVES} langkah di atas par` },
    { stars: 1, text: "Pesan terbuka" },
  ];
  return el("article", { class: "lesson" }, [
    el("span", { class: "lesson-number", text: String(LESSONS.length + 1) }),
    el("h3", { text: "Hemat langkah, kejar bintang" }),
    el("p", { text: `Satu putaran atau satu tebakan = 1 langkah. Petunjuk = ${HINT_COST} langkah.` }),
    el("ul", { class: "score-list" }, rows.map((row) => el("li", {}, [starRow(row.stars, MAX_STARS, "stars small"), el("span", { text: row.text })]))),
    el("p", { class: "muted", text: "Keyboard: ← → putar, huruf A–Z menebak, 1/2 pilih roda, H petunjuk, R ulang, Esc kembali." }),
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
