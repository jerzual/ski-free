import type { NonEmpty } from "../game/rng";

export const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
} as const;
export type Scale = keyof typeof SCALES;

/** Chords of a song, as degrees of its scale: 0 is the root. */
export const JUNGLE_PROGRESSIONS: Record<Scale, NonEmpty<NonEmpty<number>>> = {
  aeolian: [[0], [0, 5], [0, 3], [0, 6]],
  dorian: [[0], [0, 3], [0, 6]],
};

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const noteName = (midi: number): string => NOTE_NAMES[midi % 12]!;

export const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Speed at which to play a sound, to raise it by a number of semitones. */
export const semitonesToRate = (semitones: number): number => 2 ** (semitones / 12);

const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

export function isInScale(midi: number, root: number, scale: Scale): boolean {
  return (SCALES[scale] as readonly number[]).includes(modulo(midi - root, 12));
}

/** Degrees below 0 or above 6 continue in the octaves around. */
export function degreeToMidi(root: number, scale: Scale, degree: number): number {
  const steps = SCALES[scale];
  return root + steps[modulo(degree, steps.length)]! + 12 * Math.floor(degree / steps.length);
}

/** Moves a note by octaves, into the 12 semitones from `low`. */
export const foldInto = (midi: number, low: number): number => low + modulo(midi - low, 12);

/** Minor or major 9th chord, stacked in thirds from a root between D3 and C#4. */
export function ninthChord(root: number, scale: Scale, degree: number): number[] {
  const base = degreeToMidi(root, scale, degree);
  const shift = foldInto(base, 50) - base;
  return [0, 2, 4, 6, 8].map((third) => degreeToMidi(root, scale, degree + third) + shift);
}
