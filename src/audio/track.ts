/** Music as plain data: positions are in steps (16th notes), and know nothing about seconds. */
export const STEPS_PER_BAR = 16;

export const DRUMS = ["kick", "snare", "hat", "ride", "crash"] as const;
export type Drum = (typeof DRUMS)[number];

export const LAYERS = ["drums", "bass", "pad"] as const;
export type Layer = (typeof LAYERS)[number];

export interface DrumNote {
  layer: "drums";
  step: number;
  drum: Drum;
  /** From 0 to 1. */
  velocity: number;
  /** Semitones above the original sound. */
  pitch: number;
  isReversed: boolean;
  /** Also sent to the echo. */
  hasEcho: boolean;
}

export interface PitchedNote {
  layer: "bass" | "pad";
  step: number;
  /** Length, in steps. */
  steps: number;
  midi: number;
  /** Note to slide from. */
  slideFrom?: number;
}

export type Note = DrumNote | PitchedNote;

export interface Section {
  /** Length, in steps. */
  steps: number;
  notes: readonly Note[];
}

export interface Track {
  /** Beats per minute. */
  tempo: number;
  /** Position of every second step between its neighbours: 0.5 is straight. */
  swing: number;
  /** Endless: any number gives a section, and always the same one. */
  section(index: number): Section;
}
