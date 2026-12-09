/** The Latin alphabet both rings of the cipher wheel carry. */
export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const ALPHABET_SIZE = ALPHABET.length;

export function isLetter(char: string): boolean {
  return char.length === 1 && ALPHABET.includes(char);
}

/** 0 for A … 25 for Z. */
export function letterIndex(letter: string): number {
  return ALPHABET.indexOf(letter);
}

/** Wraps any whole number into 0 … 25, so shifting past Z comes back round to A. */
export function wrap(shift: number): number {
  return ((shift % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

export function shiftLetter(letter: string, shift: number): string {
  return ALPHABET[wrap(letterIndex(letter) + shift)];
}

/** The shift that turns `from` into `to`. */
export function shiftBetween(from: string, to: string): number {
  return wrap(letterIndex(to) - letterIndex(from));
}

/**
 * Which wheel a letter uses: letters (spaces don't count) take the wheels in
 * turn, so with two wheels the 1st, 3rd, 5th… letter use wheel 1.
 */
export function wheelsOfLetters(text: string, wheelCount: number): number[] {
  let letters = 0;
  return [...text].map((char) => (isLetter(char) ? letters++ % wheelCount : -1));
}

/** Encrypts: every letter moves forward by its wheel's key; spaces stay. */
export function encrypt(plain: string, keys: readonly number[]): string {
  const wheels = wheelsOfLetters(plain, keys.length);
  return [...plain].map((char, i) => (wheels[i] < 0 ? char : shiftLetter(char, keys[wheels[i]]))).join("");
}

/** Decrypts with the wheels as they are set now: every letter moves back by its wheel's shift. */
export function decrypt(cipher: string, shifts: readonly number[]): string {
  return encrypt(cipher, shifts.map((shift) => -shift));
}

/** Only capital letters and single spaces survive, so every message is wheel-friendly. */
export function normalizePlain(text: string): string {
  return text
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .replace(/ +/g, " ")
    .trim();
}
