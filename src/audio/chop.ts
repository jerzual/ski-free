import type { Rng } from "../game/rng";
import type { DrumBar } from "./patterns";
import { DRUMS, STEPS_PER_BAR } from "./track";

const ROWS = [...DRUMS, "pitch"] as const;
const SLICE_STEPS = 2;
const SLICES = STEPS_PER_BAR / SLICE_STEPS;
/** The first beat and the two main snares, which keep the beat readable. */
export const FIXED_SLICES: readonly number[] = [0, 2, 6];

const empty = (row: (typeof ROWS)[number], length: number) =>
  (row === "pitch" ? "0" : ".").repeat(length);

function cut(bar: DrumBar, start: number, end: number): DrumBar {
  return Object.fromEntries(
    ROWS.map((row) => [row, (bar[row] ?? empty(row, STEPS_PER_BAR)).slice(start, end)]),
  );
}

/** Puts pieces of bars one after the other. */
function join(parts: readonly DrumBar[], lengths: readonly number[]): DrumBar {
  return Object.fromEntries(
    ROWS.map((row) => [row, parts.map((part, i) => part[row] ?? empty(row, lengths[i]!)).join("")]),
  );
}

/**
 * Cuts a bar in 8 slices, and rearranges some of them as with a sampler. `amount` is the chance
 * for each slice to change.
 */
export function chopBar(bar: DrumBar, amount: number, rng: Rng): DrumBar {
  const original = Array.from({ length: SLICES }, (_, i) =>
    cut(bar, i * SLICE_STEPS, (i + 1) * SLICE_STEPS),
  );
  const slices: DrumBar[] = [];
  original.forEach((slice, i) => {
    if (FIXED_SLICES.includes(i) || !rng.chance(amount)) {
      slices.push(slice);
      return;
    }
    const edit = rng.pick(["move", "move", "repeat", "reverse", "pitch"]);
    if (edit === "move") slices.push(original[rng.int(0, SLICES - 1)]!);
    else if (edit === "repeat") slices.push(slices[i - 1]!);
    else if (edit === "reverse") slices.push({ snare: "<." });
    else slices.push({ ...slice, pitch: String(rng.int(2, 5)).repeat(SLICE_STEPS) });
  });
  return join(slices, Array<number>(SLICES).fill(SLICE_STEPS));
}

/** Replaces the second half of a bar. */
export function addFill(bar: DrumBar, fill: DrumBar): DrumBar {
  const half = STEPS_PER_BAR / 2;
  return join([cut(bar, 0, half), fill], [half, half]);
}
