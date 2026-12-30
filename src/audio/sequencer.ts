import { type Arrangement, type Note, type Section, STEPS_PER_BAR, type Track } from "./track";

const STEPS_PER_BEAT = STEPS_PER_BAR / 4;

export interface SequencerOptions {
  lookaheadSeconds: number;
  /** Plays a note at an exact time, slightly in the future. */
  play(note: Note, time: number, stepSeconds: number): void;
  /** Section to start from: the first one by default. */
  firstSection?: number;
  /** Asked at the start of every bar. */
  getArrangement?(): Arrangement;
}

/**
 * Turns steps into seconds, and hands over the notes shortly before they are due. `tick` must be
 * called more often than the lookahead. After a longer freeze, the music resumes where it was,
 * rather than playing everything it missed at once.
 */
export function createSequencer(track: Track, startTime: number, options: SequencerOptions) {
  const stepSeconds = 60 / track.tempo / STEPS_PER_BEAT;
  /** When step 0 was played, or would have been without freezes. */
  let origin = startTime;
  let step = 0;
  let sectionIndex = options.firstSection ?? 0;
  let sectionStart = 0;
  let previousStart = 0;
  let stalls = 0;
  let arrangement: Arrangement = "normal";
  let section: Section;
  let notesByStep: Map<number, Note[]>;

  const load = () => {
    section = track.section(sectionIndex, arrangement);
    notesByStep = new Map();
    for (const note of section.notes) {
      const notes = notesByStep.get(note.step);
      if (notes) notes.push(note);
      else notesByStep.set(note.step, [note]);
    }
  };
  load();

  const timeOf = (n: number) => origin + (n % 2 ? n - 1 + 2 * track.swing : n) * stepSeconds;

  return {
    /** Number of times the music had to wait: each one can be heard. */
    get stalls() {
      return stalls;
    },
    /** Section and step heard at a given time, for display. */
    positionAt(time: number): { section: number; step: number } {
      const heard = Math.max(0, Math.floor((time - origin) / stepSeconds));
      return heard < sectionStart
        ? { section: sectionIndex - 1, step: heard - previousStart }
        : { section: sectionIndex, step: heard - sectionStart };
    },
    tick(now: number): void {
      if (timeOf(step) < now) {
        origin += now - timeOf(step);
        stalls++;
      }
      while (timeOf(step) < now + options.lookaheadSeconds) {
        const wanted = options.getArrangement?.() ?? "normal";
        if ((step - sectionStart) % STEPS_PER_BAR === 0 && wanted !== arrangement) {
          arrangement = wanted;
          load();
        }
        for (const note of notesByStep.get(step - sectionStart) ?? []) {
          options.play(note, timeOf(step), stepSeconds);
        }
        step++;
        if (step - sectionStart >= section.steps) {
          previousStart = sectionStart;
          sectionStart = step;
          sectionIndex++;
          load();
        }
      }
    },
  };
}

export type Sequencer = ReturnType<typeof createSequencer>;
