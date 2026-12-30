import { expect, it } from "vitest";
import {
  type DrumBar,
  JUNGLE_BASSES,
  JUNGLE_BREAKS,
  JUNGLE_FILLS,
  JUNGLE_HOOVERS,
  JUNGLE_STABS,
  parseDrumBar,
} from "./patterns";
import { STEPS_PER_BAR } from "./track";

function expectValid({ pitch, ...drums }: DrumBar, steps: number) {
  if (pitch) expect(pitch).toMatch(new RegExp(`^\\d{${steps}}$`));
  for (const row of Object.values(drums)) expect(row).toMatch(new RegExp(`^[XxE<.]{${steps}}$`));
}

it("has one valid character per step in every drum pattern", () => {
  for (const { main, answer } of JUNGLE_BREAKS) {
    for (const bar of [main, answer]) {
      expectValid(bar, STEPS_PER_BAR);
      expect(bar.kick![0]).toBe("X");
      expect(bar.snare![4]).toBe("X");
    }
  }
  for (const fill of JUNGLE_FILLS) expectValid(fill, STEPS_PER_BAR / 2);
});

it("keeps stabs, basses and hoovers inside 2 bars, one note at a time", () => {
  for (const stab of JUNGLE_STABS) expect(stab).toMatch(/^[X.]{32}$/);
  for (const bass of [...JUNGLE_BASSES, ...JUNGLE_HOOVERS]) {
    bass.forEach(({ step, steps }, i) => {
      expect(step + steps).toBeLessThanOrEqual(bass[i + 1]?.step ?? 2 * STEPS_PER_BAR);
    });
  }
});

it("turns a bar into notes", () => {
  const bar = { snare: "x..............<", pitch: "0000000000000003" };
  expect(parseDrumBar(bar, 16)).toMatchObject([
    { drum: "snare", step: 16, velocity: 0.4, pitch: 0, isReversed: false },
    { drum: "snare", step: 31, velocity: 0.8, pitch: 3, isReversed: true },
  ]);
});
