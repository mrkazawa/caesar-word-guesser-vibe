/** Small synthesised sound effects: no audio files to download. */

interface Note {
  readonly frequency: number;
  readonly duration: number;
  readonly wave: OscillatorType;
  readonly volume: number;
  readonly delay?: number;
}

/** A major pentatonic scale, so any run of notes sounds pleasant. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const ATTACK_S = 0.01;
const SILENT_GAIN = 0.0001;
const TAIL_S = 0.02;

export class Sound {
  private context: AudioContext | null = null;
  enabled: boolean;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }

  /** A ratchet click per notch, pitched by where the wheel is so turning sounds like a dial. */
  tick(shift: number): void {
    const note = SCALE[shift % SCALE.length];
    this.tone({ frequency: note * 2, duration: 0.03, wave: "square", volume: 0.03 });
  }

  select(): void {
    this.tone({ frequency: SCALE[2], duration: 0.07, wave: "triangle", volume: 0.1 });
  }

  /** The wheel spinning to a guess: a quick rising sweep. */
  spin(): void {
    [0, 2, 4].forEach((step, i) => this.tone({ frequency: SCALE[step] * 2, duration: 0.05, wave: "square", volume: 0.03, delay: i * 0.04 }));
  }

  hint(): void {
    this.tone({ frequency: SCALE[5], duration: 0.18, wave: "sine", volume: 0.1 });
  }

  invalid(): void {
    this.tone({ frequency: 180, duration: 0.12, wave: "square", volume: 0.05 });
  }

  reset(): void {
    this.tone({ frequency: 440, duration: 0.07, wave: "triangle", volume: 0.08 });
    this.tone({ frequency: 330, duration: 0.09, wave: "triangle", volume: 0.08, delay: 0.05 });
  }

  win(): void {
    [0, 2, 4, 5, 7].forEach((step, i) => this.tone({ frequency: SCALE[step], duration: 0.35, wave: "triangle", volume: 0.12, delay: i * 0.08 }));
  }

  star(index: number): void {
    this.tone({ frequency: SCALE[4 + index], duration: 0.25, wave: "sine", volume: 0.14 });
  }

  /** Time up or a skipped round: a falling buzz. */
  lose(): void {
    this.tone({ frequency: 330, duration: 0.2, wave: "sawtooth", volume: 0.06 });
    this.tone({ frequency: 196, duration: 0.4, wave: "sawtooth", volume: 0.06, delay: 0.15 });
  }

  private tone({ frequency, duration, wave, volume, delay = 0 }: Note): void {
    const context = this.audio();
    if (!context) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + ATTACK_S);
    gain.gain.exponentialRampToValueAtTime(SILENT_GAIN, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + TAIL_S);
  }

  /** Created on first use: browsers only allow audio after a user gesture. */
  private audio(): AudioContext | null {
    if (!this.enabled || typeof AudioContext === "undefined") return null;
    // Before the first tap or key press the browser would refuse (and warn); stay silent instead.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    this.context ??= new AudioContext();
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }
}

/** A short buzz on phones that support it; ignored elsewhere. */
export function buzz(pattern: number | number[]): void {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}
