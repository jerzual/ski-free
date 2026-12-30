import type { NonEmpty } from "../game/rng";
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

/** A bar, and another one that answers it. The first beat and the snare of beat 2 never move. */
export interface Break {
  name: string;
  main: DrumBar;
  answer: DrumBar;
}

export const JUNGLE_BREAKS: NonEmpty<Break> = [
  {
    name: "rolling",
    main: { kick: "X.X.......XX....", snare: "....X..x.x..X..x", hat: "X.x.X.x.X.x.X.x." },
    // The last snare comes late, which pulls towards the next bar.
    answer: { kick: "X.X.......X.....", snare: "....X..x.x....X.", hat: "X.x.X.x.X.x.X.x." },
  },
  {
    name: "stepping",
    main: { kick: "X..X......X.....", snare: "....X..x....X..x", hat: "x.X.x.X.x.X.x.X." },
    answer: { kick: "X..X....x.X..X..", snare: "....X..x.x..X.x.", hat: "x.X.x.X.x.X.x.X." },
  },
  {
    name: "tumbling",
    main: { kick: "X.....X...X.....", snare: "....X.x..x..X.xx", hat: "X.x.X.x.X.x.X.x." },
    answer: { kick: "X.X...X....X....", snare: "....X.x..X..X..x", hat: "X.x.X.x.X.x.X.x." },
  },
  {
    name: "skipping",
    main: { kick: "X..X..X...X..X..", snare: "....X....x..X...", hat: "X.xxX.x.X.xxX.x." },
    answer: { kick: "X..X......XX....", snare: "....X..X.x..X.x.", hat: "X.xxX.x.X.xxX.x." },
  },
  {
    name: "heavy",
    main: { kick: "X.......X.X.....", snare: "....X.......X..x", hat: "x.x.x.x.x.x.x.xx" },
    answer: { kick: "X......X..X.....", snare: "....X..x..x.X.X.", hat: "x.x.x.x.x.x.x.xx" },
  },
];

/** Second half of the last bar before a change. */
export const JUNGLE_FILLS: NonEmpty<DrumBar> = [
  { snare: "X.xxXXXX", pitch: "00002357" },
  { snare: "XxXxXXXX", pitch: "77553200" },
  { kick: "X.X.....", snare: "..x.X.E." },
  { kick: "X..X..X.", snare: ".x..x..X", pitch: "00000005" },
  { snare: "X.X.X.<.", hat: "x.x.x...", pitch: "02040000" },
];

/** Over 2 bars, in steps. Degrees of the scale, relative to the root of the chord. */
export type MelodicPattern = readonly {
  step: number;
  steps: number;
  degree: number;
  slideFrom?: number;
}[];

export const JUNGLE_BASSES: NonEmpty<MelodicPattern> = [
  // Lazy, with a climb at the end.
  [
    { step: 0, steps: 7, degree: 0 },
    { step: 10, steps: 5, degree: 0 },
    { step: 22, steps: 4, degree: 2 },
    { step: 26, steps: 6, degree: -1, slideFrom: 2 },
  ],
  // Follows the kicks.
  [
    { step: 0, steps: 2, degree: 0 },
    { step: 2, steps: 6, degree: 0 },
    { step: 10, steps: 6, degree: 4, slideFrom: 0 },
    { step: 16, steps: 6, degree: 0 },
    { step: 26, steps: 5, degree: -1 },
  ],
  // One long note, then a short answer.
  [
    { step: 0, steps: 14, degree: 0 },
    { step: 20, steps: 3, degree: 4 },
    { step: 24, steps: 3, degree: 2 },
    { step: 28, steps: 4, degree: 0, slideFrom: 2 },
  ],
  // Off the beat.
  [
    { step: 3, steps: 5, degree: 0 },
    { step: 10, steps: 3, degree: 0 },
    { step: 14, steps: 4, degree: 2 },
    { step: 19, steps: 5, degree: 0 },
    { step: 27, steps: 5, degree: -1, slideFrom: 0 },
  ],
  // Bouncing.
  [
    { step: 0, steps: 3, degree: 0 },
    { step: 6, steps: 3, degree: 0 },
    { step: 12, steps: 4, degree: 4 },
    { step: 16, steps: 3, degree: 0 },
    { step: 22, steps: 3, degree: 2 },
    { step: 28, steps: 4, degree: -1, slideFrom: 2 },
  ],
];

/** Over 2 bars. The echo fills the gaps. */
export const JUNGLE_STABS: NonEmpty<string> = [
  "X.....X.........................",
  "...X..X...........X.............",
  "X..X..X.................X.......",
  "......X...X...........X...X.....",
  "..X.............X..X............",
];

/** Over 2 bars, during a chase. Degrees relative to the root of the chord. */
export const JUNGLE_HOOVERS: NonEmpty<MelodicPattern> = [
  [
    { step: 0, steps: 6, degree: 0 },
    { step: 6, steps: 6, degree: 2 },
    { step: 12, steps: 4, degree: 1 },
    { step: 16, steps: 14, degree: 0 },
  ],
  [
    { step: 0, steps: 3, degree: 0 },
    { step: 3, steps: 3, degree: 0 },
    { step: 6, steps: 8, degree: 4 },
    { step: 16, steps: 3, degree: 0 },
    { step: 19, steps: 3, degree: 0 },
    { step: 22, steps: 8, degree: 2 },
  ],
  [
    { step: 4, steps: 10, degree: 0 },
    { step: 20, steps: 4, degree: 2 },
    { step: 24, steps: 8, degree: -1 },
  ],
];
