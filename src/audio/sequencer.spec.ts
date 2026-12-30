import { expect, it } from "vitest";
import { createSequencer } from "./sequencer";
import type { Arrangement, Note, Track } from "./track";

/** 150 BPM: a step lasts 0.1 s. Sections of 4 steps, whose notes are numbered from the start. */
const track = (swing = 0.5): Track => ({
  tempo: 150,
  swing,
  root: 28,
  color: { breakPitch: 0, padCutoff: 0, stabCutoff: 0 },
  section: (index) => ({
    steps: 4,
    notes: [0, 1, 2, 3].map((step) => {
      return { layer: "bass", step, steps: 1, midi: index * 4 + step };
    }),
  }),
});

function record(swing?: number, firstSection?: number) {
  const played: { midi: number; time: number }[] = [];
  const play = (note: Note, time: number) => {
    if (note.layer !== "drums") played.push({ midi: note.midi, time });
  };
  const sequencer = createSequencer(track(swing), 1, {
    lookaheadSeconds: 0.2,
    play,
    firstSection,
  });
  return { played, sequencer };
}

it("plays every note once, on time, across sections", () => {
  const { played, sequencer } = record();
  for (let now = 0.9; now < 3; now += 0.025) sequencer.tick(now);
  expect(played.length).toBeGreaterThan(20);
  played.forEach(({ midi, time }, i) => {
    expect(midi).toBe(i);
    expect(time).toBeCloseTo(1 + i * 0.1);
  });
  expect(sequencer.stalls).toBe(0);
});

it("delays every second step when it swings", () => {
  const { played, sequencer } = record(0.6);
  sequencer.tick(1.2);
  expect(played.map(({ time }) => Number(time.toFixed(3)))).toEqual([1.2, 1.32]);
});

it("resumes where it was after a freeze, without skipping or rushing notes", () => {
  const { played, sequencer } = record();
  sequencer.tick(1);
  sequencer.tick(1.5);
  sequencer.tick(1.6);
  expect(sequencer.stalls).toBe(1);
  expect(played.map(({ midi }) => midi)).toEqual(played.map((_, i) => i));
  const gaps = played.slice(1).map(({ time }, i) => time - played[i]!.time);
  for (const gap of gaps) expect(gap).toBeGreaterThan(0.099);
});

it("knows what is being heard, even when the next section is already scheduled", () => {
  const { sequencer } = record();
  sequencer.tick(1);
  sequencer.tick(1.15);
  sequencer.tick(1.25);
  expect(sequencer.positionAt(1.25)).toEqual({ section: 0, step: 2 });
  expect(sequencer.positionAt(1.42)).toEqual({ section: 1, step: 0 });
});

it("can start from any section", () => {
  const { played, sequencer } = record(0.5, 3);
  sequencer.tick(1);
  expect(played[0]).toEqual({ midi: 12, time: 1 });
  expect(sequencer.positionAt(1.15)).toEqual({ section: 3, step: 1 });
});

it("changes the arrangement at the start of a bar only", () => {
  let arrangement: Arrangement = "normal";
  const played: string[] = [];
  const long: Track = {
    ...track(),
    section: (_, wanted = "normal") => ({
      steps: 32,
      notes: Array.from({ length: 32 }, (_note, step) => {
        return { layer: wanted === "chase" ? "hoover" : "pad", step, steps: 1, midi: 60 };
      }),
    }),
  };
  const sequencer = createSequencer(long, 0, {
    lookaheadSeconds: 0.1,
    play: ({ layer }) => played.push(layer),
    getArrangement: () => arrangement,
  });
  for (let now = 0; now < 3; now += 0.05) {
    if (now > 0.5) arrangement = "chase";
    sequencer.tick(now);
  }
  expect(played.indexOf("hoover")).toBe(16);
  expect(played.lastIndexOf("pad")).toBe(15);
});
