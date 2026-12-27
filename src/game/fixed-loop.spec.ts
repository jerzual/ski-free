import { expect, it, vi } from "vitest";
import { createFixedLoop } from "./fixed-loop";

it("runs the same number of steps at any refresh rate", () => {
  for (const fps of [30, 60, 144]) {
    const step = vi.fn();
    const advance = createFixedLoop(step, 1 / 64, 0.1);
    for (let i = 0; i < fps * 2; i++) advance(1 / fps);
    expect(Math.abs(step.mock.calls.length - 128)).toBeLessThanOrEqual(1);
  }
});

it("reports the progress towards the next step", () => {
  const advance = createFixedLoop(() => {}, 0.25, 1);
  expect(advance(0.125)).toBe(0.5);
  expect(advance(0.25)).toBe(0.5);
});

it("does not catch up after a long pause", () => {
  const step = vi.fn();
  createFixedLoop(step, 0.02, 0.1)(60);
  expect(step.mock.calls.length).toBeLessThanOrEqual(5);
});
