import { createRng, type Rng } from "../game/rng";
import { addFill, chopBar } from "./chop";
import { type DrumBar, JUNGLE_BASSES, JUNGLE_FILLS, JUNGLE_STABS, parseDrumBar } from "./patterns";
import type { SectionKind, SongIdentity } from "./song";
import { degreeToMidi, foldInto, ninthChord } from "./theory";
import { type Arrangement, type PitchedNote, type Section, STEPS_PER_BAR } from "./track";

const BARS: Record<SectionKind, number> = { intro: 4, groove: 8, drop: 8, breakdown: 8 };
/** Chance for each slice of the break to be rearranged. */
const CHOPPING = { groove: 0.2, drop: 0.45, chase: 0.6 };
const RIDE = "x.x.x.x.x.x.x.x.";
const FAST_HAT = "XxxxXxxxXxxxXxxx";
const PHRASE_STEPS = 2 * STEPS_PER_BAR;
/** Lowest note of the bass, E1: lower ones can't be heard on most speakers. */
const BASS_LOW = 28;
const HOOVER_LOW = 47;

/** Hats come in first, then a roll announces the next section. */
function createBuildUp(song: SongIdentity, bars: number, rng: Rng): DrumBar[] {
  const { hat } = song.drumBreak.main;
  return Array.from({ length: bars }, (_, bar) => {
    if (bar === bars - 1) return addFill({ hat }, rng.pick(JUNGLE_FILLS));
    return bar >= bars - 3 ? { hat } : {};
  });
}

function createDrums(
  song: SongIdentity,
  kind: SectionKind,
  arrangement: Arrangement,
  bars: number,
  rng: Rng,
): DrumBar[] {
  const { main, answer } = song.drumBreak;
  const isChase = arrangement === "chase";
  if (!isChase && (kind === "intro" || kind === "breakdown")) {
    const buildUp = createBuildUp(song, bars, rng);
    const [first, ...others] =
      arrangement === "combo" ? buildUp.map((bar) => ({ ...bar, ride: RIDE })) : buildUp;
    return [kind === "breakdown" ? { ...first, crash: "X..............." } : first!, ...others];
  }

  const amount = isChase ? CHOPPING.chase : kind === "drop" ? CHOPPING.drop : CHOPPING.groove;
  return Array.from({ length: bars }, (_, bar) => {
    const isLast = bar === bars - 1;
    let result = chopBar(bar % 4 === 3 ? answer : main, amount, rng);
    if (isLast || (kind === "drop" && bar === 3 && rng.chance(0.5))) {
      result = addFill(result, rng.pick(JUNGLE_FILLS));
    }
    if ((kind === "drop" || arrangement !== "normal") && !isLast) result.ride = RIDE;
    if (isChase && !isLast) result.hat = FAST_HAT;
    if (bar === 0) result.crash = "X...............";
    return result;
  });
}

/** Notes of one layer over a whole section, in phrases of 2 bars. */
type Phrase = (start: number, index: number) => PitchedNote[];
const phrases = (bars: number, create: Phrase): PitchedNote[] =>
  Array.from({ length: bars / 2 }, (_, i) => create(i * PHRASE_STEPS, i)).flat();

/** A section only depends on the song and its number, never on what was played before. */
export function createSection(
  song: SongIdentity,
  kind: SectionKind,
  index: number,
  arrangement: Arrangement,
): Section {
  const isChase = arrangement === "chase";
  const stream = (part: string) => createRng(song.seed, "music", part, index);
  const { root, scale, progression, chordBars } = song;
  const bars = BARS[kind];
  const steps = bars * STEPS_PER_BAR;

  const degreeAt = (step: number) => {
    const chord = Math.floor(step / STEPS_PER_BAR / chordBars);
    return progression[chord % progression.length]!;
  };
  const chordAt = (step: number) => ninthChord(root, scale, degreeAt(step));

  const drums = createDrums(song, kind, arrangement, bars, stream("drums")).flatMap((bar, i) =>
    parseDrumBar(bar, i * STEPS_PER_BAR),
  );

  const padSteps = chordBars * STEPS_PER_BAR;
  const pads = Array.from({ length: bars / chordBars }, (_, i) =>
    chordAt(i * padSteps).map((midi): PitchedNote => {
      return { layer: "pad", step: i * padSteps, steps: padSteps, midi };
    }),
  ).flat();

  const bassRng = stream("bass");
  // The section ends on another pattern, which announces the next one.
  const turnaround = bassRng.pick(JUNGLE_BASSES);
  const noteAt = (step: number, degree: number, low: number) =>
    foldInto(degreeToMidi(root, scale, degreeAt(step) + degree), low);
  const bassNote = (step: number, degree: number) => noteAt(step, degree, BASS_LOW);
  const bass = phrases(bars, (start, i) => {
    if (kind === "intro" && !isChase) return [];
    if (kind === "breakdown" && !isChase) {
      return [{ layer: "bass", step: start, steps: PHRASE_STEPS - 4, midi: bassNote(start, 0) }];
    }
    const pattern = i === bars / 2 - 1 ? turnaround : song.bass;
    return pattern.map(({ step, steps: length, degree, slideFrom }): PitchedNote => {
      const at = start + step;
      return {
        layer: "bass",
        step: at,
        steps: length,
        midi: bassNote(at, degree),
        slideFrom: slideFrom === undefined ? undefined : bassNote(at, slideFrom),
      };
    });
  });

  const stabRng = stream("stab");
  const answer = stabRng.pick(JUNGLE_STABS);
  const hasStabs =
    kind === "drop" || arrangement === "combo" || (kind === "groove" && stabRng.chance(0.5));
  const stabs = phrases(bars, (start, i) => {
    if (isChase) return [];
    // Alone, a single stab is left to its echoes.
    const single = i % 2 === 0 ? "X" : "";
    const pattern = hasStabs ? (i === 3 ? answer : song.stab) : kind === "groove" ? "" : single;
    return [...pattern].flatMap((symbol, step) => {
      if (symbol !== "X") return [];
      const [, ...upperNotes] = chordAt(start + step);
      return upperNotes.map((midi): PitchedNote => {
        return { layer: "stab", step: start + step, steps: 2, midi };
      });
    });
  });

  const hoovers = phrases(bars, (start) =>
    song.hoover.map(({ step, steps: length, degree }): PitchedNote => {
      const at = start + step;
      return { layer: "hoover", step: at, steps: length, midi: noteAt(at, degree, HOOVER_LOW) };
    }),
  );

  return { steps, notes: [...drums, ...bass, ...stabs, ...(isChase ? hoovers : []), ...pads] };
}
