import { type Drum, type DrumNote, DRUMS, STEPS_PER_BAR } from "./track";

/**
 * One bar, with one character per step for each drum:
 * `X` accent, `x` ghost note, `<` reversed hit, `E` accent with an echo, `.` nothing.
 */
export interface DrumBar extends Partial<Record<Drum, string>> {
  /** Semitones added to every hit of the step, from 0 to 9. */
  pitch?: string;
}

const VELOCITIES: Record<string, number> = { X: 1, E: 1, "<": 0.8, x: 0.4 };

export function parseDrumBar(bar: DrumBar, firstStep = 0): DrumNote[] {
  const notes: DrumNote[] = [];
  for (let i = 0; i < STEPS_PER_BAR; i++) {
    for (const drum of DRUMS) {
      const symbol = bar[drum]?.[i] ?? ".";
      if (symbol === ".") continue;
      notes.push({
        layer: "drums",
        step: firstStep + i,
        drum,
        velocity: VELOCITIES[symbol]!,
        pitch: Number(bar.pitch?.[i] ?? 0),
        isReversed: symbol === "<",
        hasEcho: symbol === "E",
      });
    }
  }
  return notes;
}

const ROLLING: DrumBar = {
  kick: "X.X.......XX....",
  snare: "....X..x.x..X..x",
  hat: "X.x.X.x.X.x.X.x.",
};

/** The last snare comes late, which pulls towards the next bar. */
const LATE_SNARE: DrumBar = {
  kick: "X.X.......X.....",
  snare: "....X..x.x....X.",
  hat: "X.x.X.x.X.x.X.x.",
};

/** Eight bars of chopped break. */
export const JUNGLE_BREAK: readonly DrumBar[] = [
  { ...ROLLING, crash: "X..............." },
  ROLLING,
  { ...ROLLING, kick: "X.X...X...XX....", ride: "x.x.x.x.x.x.x.x." },
  { ...LATE_SNARE, ride: "x.x.x.x.x.x.x.x." },
  { ...ROLLING, snare: "....X..x.x..X.<." },
  { ...ROLLING, kick: "X.X..X....XX....", snare: "....X..x.x..XxxX" },
  { ...LATE_SNARE, snare: "....X..x.x..E.x.", ride: "x.x.x.x.x.x.x.x." },
  {
    kick: "X.X.....X.......",
    snare: "....X..xX.xxXXXX",
    hat: "X.x.X.x.........",
    pitch: "0000000000002357",
  },
];
