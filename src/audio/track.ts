/** Music as plain data: positions are in steps (16th notes), and know nothing about seconds. */
export const STEPS_PER_BAR = 16;

export const DRUMS = ["kick", "snare", "hat", "ride", "crash"] as const;
export type Drum = (typeof DRUMS)[number];

export const LAYERS = ["drums", "bass", "stab", "hoover", "pad"] as const;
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
  layer: Exclude<Layer, "drums">;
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

/** What changes the instruments from one track to another. */
export interface SoundColor {
  /** Semitones added to every drum. Breaks were sped up, which also raised them. */
  breakPitch: number;
  /** Brightness of the pads and stabs, in Hz. */
  padCutoff: number;
  stabCutoff: number;
}

/** `combo` adds the hook and the ride to any section, `chase` turns it into a wild drop. */
export type Arrangement = "normal" | "combo" | "chase";

export interface Track {
  /** Beats per minute. */
  tempo: number;
  /** Position of every second step between its neighbours: 0.5 is straight. */
  swing: number;
  color: SoundColor;
  /** MIDI note, in the lowest octave. */
  root: number;
  /**
   * Endless: any number gives a section, and always the same one. The arrangement changes its
   * notes, never its length.
   */
  section(index: number, arrangement?: Arrangement): Section;
}
