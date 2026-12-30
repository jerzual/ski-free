import { expect, it } from "vitest";
import { config } from "../../game/config";
import { BITES, bitesAt, hatFlight, heldAt, yetiPose } from "./yeti-pose";

const { eatSeconds, burpSeconds } = config.yeti;
const times = Array.from({ length: 100 }, (_, i) => (i / 100) * eatSeconds);
const eat = (seconds: number) => yetiPose({ state: "eating", seconds });

it("runs with one leg forward and the other one back", () => {
  for (const seconds of times) {
    const [left, right] = yetiPose({ state: "chasing", seconds }).legForward;
    expect(left).toBeCloseTo(-right);
  }
});

it("opens the mouth wide before each bite, and shuts it on the skier", () => {
  for (const [i, bite] of BITES.entries()) {
    expect(bitesAt(bite - 0.01)).toBe(i);
    expect(eat(bite - 0.12).jaw).toBeGreaterThan(0.8);
    expect(eat(bite).jaw).toBeLessThan(0.3);
  }
});

it("brings the next part of the skier to the mouth between bites", () => {
  const sides = BITES.map((bite) => heldAt(bite).side);
  expect(sides).toEqual([...sides].sort((a, b) => b - a));
  expect(new Set(sides).size).toBe(BITES.length);
});

it("gives the hat back with a burp, and leaves time to see it land", () => {
  expect(bitesAt(burpSeconds)).toBe(BITES.length);
  expect(hatFlight(burpSeconds - 0.01)).toBeNull();
  expect(eat(burpSeconds + 0.1).jaw).toBeGreaterThan(0.5);
  expect(hatFlight(eatSeconds - 0.8)).toBe(1);
});
