import { JUNGLE_BREAK, parseDrumBar } from "./patterns";
import { type PitchedNote, type Section, STEPS_PER_BAR, type Track } from "./track";

/** A minor. */
export const JUNGLE_LOOP_ROOT = 33;

/** Bar, step in the bar, length in steps, note, and note to slide from. */
const BASS: [bar: number, step: number, steps: number, midi: number, slideFrom?: number][] = [
  [0, 0, 7, 33],
  [0, 10, 5, 33],
  [1, 6, 4, 36],
  [1, 10, 6, 31, 36],
  [2, 0, 7, 33, 31],
  [2, 10, 5, 33],
  [3, 6, 3, 40],
  [3, 10, 6, 33, 40],
  [4, 0, 7, 29],
  [4, 10, 5, 29],
  [5, 6, 4, 33],
  [5, 10, 6, 31, 33],
  [6, 0, 7, 29, 31],
  [6, 10, 5, 29],
  [7, 0, 6, 31],
  [7, 8, 8, 28, 31],
];

/** Am9, then Fmaj9: 4 bars each. */
const CHORDS = [
  [57, 60, 64, 67, 71],
  [53, 57, 60, 64, 67],
];
const CHORD_STEPS = 4 * STEPS_PER_BAR;

const bass = BASS.map(([bar, step, steps, midi, slideFrom]): PitchedNote => {
  return { layer: "bass", step: bar * STEPS_PER_BAR + step, steps, midi, slideFrom };
});
const pads = CHORDS.flatMap((chord, i) =>
  chord.map((midi): PitchedNote => {
    return { layer: "pad", step: i * CHORD_STEPS, steps: CHORD_STEPS, midi };
  }),
);
const drums = JUNGLE_BREAK.flatMap((bar, i) => parseDrumBar(bar, i * STEPS_PER_BAR));

const loop: Section = {
  steps: JUNGLE_BREAK.length * STEPS_PER_BAR,
  notes: [...drums, ...bass, ...pads],
};

/** Written by hand, to prove the sound. Generated songs will replace it. */
export const jungleLoop: Track = { tempo: 164, swing: 0.55, section: () => loop };
