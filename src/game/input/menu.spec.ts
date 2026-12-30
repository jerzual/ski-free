import { describe, expect, it } from "vitest";
import { createMenuInput, readMenuInput } from "./menu";

const pad = (y: number, ...pressed: number[]) => ({
  axes: [0, y],
  buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })),
  connected: true,
});

/** Total moves while holding the same input. */
function hold(input: ReturnType<typeof createMenuInput>, held: ReturnType<typeof pad>, frames = 1) {
  let moves = 0;
  for (let i = 0; i < frames; i++) moves += readMenuInput(input, [held], 1 / 60, true).move;
  return moves;
}

describe("readMenuInput", () => {
  it("moves with the stick and the D-pad, once per press", () => {
    const input = createMenuInput();
    expect(hold(input, pad(1), 10)).toBe(1);
    expect(hold(input, pad(0))).toBe(0);
    expect(hold(input, pad(-1), 10)).toBe(-1);
    expect(hold(input, pad(0))).toBe(0);
    expect(hold(input, pad(0, 13))).toBe(1);
    expect(hold(input, pad(0, 12))).toBe(-1);
    expect(hold(input, pad(0.3))).toBe(0);
  });

  it("repeats when held", () => {
    const moves = hold(createMenuInput(), pad(1), 60);
    expect(moves).toBeGreaterThan(2);
    expect(moves).toBeLessThan(8);
  });

  it("ignores the stick held to steer when the menu opens, until it is released", () => {
    const input = createMenuInput();
    readMenuInput(input, [pad(1)], 1 / 60, false);
    expect(hold(input, pad(1), 120)).toBe(0);
    expect(hold(input, pad(0))).toBe(0);
    expect(hold(input, pad(1))).toBe(1);
  });

  it("goes back once per press, in menus only", () => {
    const input = createMenuInput();
    expect(readMenuInput(input, [pad(0, 1)], 1 / 60, false).back).toBe(false);
    expect(readMenuInput(input, [pad(0, 1)], 1 / 60, true).back).toBe(false);
    readMenuInput(input, [pad(0)], 1 / 60, true);
    expect(readMenuInput(input, [pad(0, 1)], 1 / 60, true).back).toBe(true);
    expect(readMenuInput(input, [pad(0, 1)], 1 / 60, true).back).toBe(false);
  });
});

it("adjusts with left and right, apart from moving", () => {
  const input = createMenuInput();
  const read = (held: ReturnType<typeof pad>) => {
    const { move, adjust } = readMenuInput(input, [held], 1 / 60, true);
    readMenuInput(input, [pad(0)], 1 / 60, true);
    return [move, adjust];
  };
  expect(read(pad(0, 14))).toEqual([0, -1]);
  expect(read(pad(0, 15))).toEqual([0, 1]);
  expect(read({ ...pad(0), axes: [0.9, 0.6] })).toEqual([0, 1]);
  expect(read({ ...pad(0), axes: [0.6, 0.9] })).toEqual([1, 0]);
});
