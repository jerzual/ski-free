import { describe, expect, it } from "vitest";
import { JUNGLE_LOOP_ROOT, jungleLoop } from "./jungle-loop";
import { JUNGLE_BREAK, parseDrumBar } from "./patterns";
import { isInScale } from "./theory";
import { STEPS_PER_BAR } from "./track";

describe("drum patterns", () => {
  it("have one valid character per step", () => {
    for (const { pitch = "0".repeat(STEPS_PER_BAR), ...drums } of JUNGLE_BREAK) {
      expect(pitch).toMatch(/^\d{16}$/);
      for (const pattern of Object.values(drums)) expect(pattern).toMatch(/^[XxE<.]{16}$/);
    }
  });

  it("become notes", () => {
    const bar = { snare: "x..............<", pitch: "0000000000000003" };
    expect(parseDrumBar(bar, 16)).toMatchObject([
      { drum: "snare", step: 16, velocity: 0.4, pitch: 0, isReversed: false },
      { drum: "snare", step: 31, velocity: 0.8, pitch: 3, isReversed: true },
    ]);
  });
});

it("keeps the jungle loop in its key, and inside its length", () => {
  const { steps, notes } = jungleLoop.section(0);
  for (const note of notes) {
    expect(note.step).toBeLessThan(steps);
    if (note.layer === "drums") continue;
    expect(note.step + note.steps).toBeLessThanOrEqual(steps);
    for (const midi of [note.midi, note.slideFrom ?? note.midi]) {
      expect(isInScale(midi, JUNGLE_LOOP_ROOT, "aeolian")).toBe(true);
    }
  }
});
