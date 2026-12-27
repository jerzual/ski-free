import { describe, expect, it } from "vitest";
import { createRng } from "./rng";

const take = (rng: ReturnType<typeof createRng>, count: number) =>
  Array.from({ length: count }, () => rng.next());

describe("createRng", () => {
  it("repeats the same values for the same seed and scope", () => {
    expect(take(createRng("yeti", 3, -4), 50)).toEqual(take(createRng("yeti", 3, -4), 50));
  });

  it("never changes between versions, so shared seeds keep their slope", () => {
    expect(take(createRng("yeti", "chunk", 0, 0), 3)).toMatchInlineSnapshot(`
      [
        0.9169062366709113,
        0.9035372701473534,
        0.9346857964992523,
      ]
    `);
  });

  it("gives every seed and neighbouring chunk its own stream", () => {
    const first = new Set<number>();
    for (const seed of ["a", "b"]) {
      for (let x = -10; x < 10; x++) {
        for (let y = -10; y < 10; y++) first.add(createRng(seed, x, y).next());
      }
    }
    expect(first.size).toBe(800);
  });

  it("does not confuse scopes that read the same once joined", () => {
    expect(createRng("s", 1, 23).next()).not.toBe(createRng("s", 12, 3).next());
  });

  it("spreads values evenly, including the first value of each stream", () => {
    const mean = (values: number[]) => values.reduce((a, b) => a + b) / values.length;
    expect(mean(take(createRng("mean"), 10_000))).toBeCloseTo(0.5, 1);
    const firsts = Array.from({ length: 10_000 }, (_, x) => createRng("mean", x, 0).next());
    expect(mean(firsts)).toBeCloseTo(0.5, 1);
  });

  it("keeps helpers within their bounds", () => {
    const rng = createRng("bounds");
    const ints = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      ints.add(rng.int(1, 3));
      const value = rng.range(-2, 5);
      expect(value).toBeGreaterThanOrEqual(-2);
      expect(value).toBeLessThan(5);
      expect(["x", "y"]).toContain(rng.pick(["x", "y"]));
    }
    expect([...ints].sort()).toEqual([1, 2, 3]);
    expect(rng.chance(0)).toBe(false);
    expect(rng.chance(1)).toBe(true);
  });
});
