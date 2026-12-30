export const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
} as const;

export const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Speed at which to play a sound, to raise it by a number of semitones. */
export const semitonesToRate = (semitones: number): number => 2 ** (semitones / 12);

export function isInScale(midi: number, root: number, scale: keyof typeof SCALES): boolean {
  const interval = (((midi - root) % 12) + 12) % 12;
  return (SCALES[scale] as readonly number[]).includes(interval);
}
