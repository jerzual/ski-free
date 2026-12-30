import { createRng, type NonEmpty } from "../game/rng";
import {
  type Break,
  JUNGLE_BASSES,
  JUNGLE_BREAKS,
  JUNGLE_HOOVERS,
  JUNGLE_STABS,
  type MelodicPattern,
} from "./patterns";
import { createSection } from "./section";
import { JUNGLE_PROGRESSIONS, type Scale } from "./theory";
import type { Track } from "./track";

export type SectionKind = "intro" | "groove" | "drop" | "breakdown";

/** A drop is made of two sections. After the end, the song goes on from the groove. */
export const FORM: NonEmpty<SectionKind> = [
  "intro",
  "groove",
  "drop",
  "drop",
  "breakdown",
  "drop",
  "drop",
];

export function sectionKind(index: number): SectionKind {
  return index === 0 ? FORM[0] : FORM[1 + ((index - 1) % (FORM.length - 1))]!;
}

/** What makes a song recognisable. Sections only vary it. */
export interface SongIdentity {
  seed: string;
  /** MIDI note, in the lowest octave. */
  root: number;
  scale: Scale;
  progression: NonEmpty<number>;
  /** How long each chord lasts, in bars. */
  chordBars: number;
  drumBreak: Break;
  bass: MelodicPattern;
  stab: string;
  hoover: MelodicPattern;
}

export interface Song extends SongIdentity, Track {}

/**
 * The same seed always gives the same song. Unlike mountains, it may change between versions, so
 * that patterns can still be improved.
 */
export function createSong(seed: string): Song {
  // One stream per part: changing one leaves the others alone.
  const stream = (part: string) => createRng(seed, "music", part);
  const rhythm = stream("rhythm");
  const harmony = stream("harmony");
  const color = stream("color");
  const scale = harmony.pick<Scale>(["aeolian", "aeolian", "dorian"]);

  const identity: SongIdentity = {
    seed,
    root: harmony.int(28, 39),
    scale,
    progression: harmony.pick(JUNGLE_PROGRESSIONS[scale]),
    chordBars: harmony.pick([2, 4, 4]),
    drumBreak: stream("break").pick(JUNGLE_BREAKS),
    bass: stream("bass").pick(JUNGLE_BASSES),
    stab: stream("stab").pick(JUNGLE_STABS),
    hoover: stream("hoover").pick(JUNGLE_HOOVERS),
  };
  return {
    ...identity,
    tempo: rhythm.int(160, 168),
    swing: rhythm.range(0.54, 0.58),
    color: {
      breakPitch: color.int(0, 4),
      padCutoff: color.range(1100, 2300),
      stabCutoff: color.range(1500, 3300),
    },
    section: (index, arrangement = "normal") =>
      createSection(identity, sectionKind(index), index, arrangement),
  };
}
