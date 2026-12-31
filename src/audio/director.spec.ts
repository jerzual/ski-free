import { describe, expect, it } from "vitest";
import { config } from "../game/config";
import { direct, type Situation } from "./director";

const run: Situation = {
  phase: "playing",
  skier: { state: "skiing", launchedBy: "jump", crashSeconds: 0, x: 0, y: 0 },
  yeti: { state: "away", x: 0, y: 0 },
  multiplier: 1,
  hunger: 0,
  hasMetYeti: true,
  isOptionsOpen: false,
};
const normal = direct(run);
const chaseFrom = (distance: number) => ({ state: "chasing", x: 0, y: -distance }) as const;

it("follows the song when nothing special happens", () => {
  expect(normal).toMatchObject({ arrangement: "normal", level: 1, drone: 0 });
});

it("rewards combos, but a chase comes first", () => {
  expect(direct({ ...run, multiplier: 2 }).arrangement).toBe("normal");
  expect(direct({ ...run, multiplier: 3 }).arrangement).toBe("combo");
  expect(direct({ ...run, multiplier: 5, yeti: chaseFrom(5) }).arrangement).toBe("chase");
});

describe("the yeti", () => {
  const hungry: Situation = { ...run, hunger: 0.9 };
  const chased: Situation = { ...run, hunger: 1, yeti: chaseFrom(5) };

  it("is announced to players who know it", () => {
    expect(direct(hungry).drone).toBeGreaterThan(0.5);
    expect(direct(chased).arrangement).toBe("chase");
  });

  it("makes the chase louder as it gets closer", () => {
    const { spawnDistance, catchDistance } = config.yeti;
    const levelAt = (distance: number) =>
      direct({ ...chased, yeti: chaseFrom(distance) }).chaseLevel;
    const levels = [18, 14, 10, 6, 4].map(levelAt);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(levelAt(spawnDistance)).toBeCloseTo(config.audio.chase.farLevel);
    expect(levelAt(spawnDistance * 3)).toBe(levelAt(spawnDistance));
    expect(levelAt(catchDistance)).toBe(1);
    expect(direct({ ...chased, yeti: { ...chaseFrom(18), state: "away" } }).chaseLevel).toBe(1);
    // The options screen is where the levels are judged.
    const options: Situation = { ...chased, yeti: chaseFrom(18), phase: "paused" };
    expect(direct({ ...options, isOptionsOpen: true }).chaseLevel).toBe(1);
  });

  it("stays a surprise for the others", () => {
    expect(direct({ ...hungry, hasMetYeti: false })).toEqual(normal);
    expect(direct({ ...chased, hasMetYeti: false })).toEqual(normal);
  });
});

it("muffles the music on a crash, then opens it as the skier gets up", () => {
  const crashSeconds = config.skier.crashSeconds;
  const lowpasses = [1, 0.75, 0.5, 0.25, 0].map(
    (left) =>
      direct({
        ...run,
        skier: { ...run.skier, state: "crashed", crashSeconds: left * crashSeconds },
      }).lowpass,
  );
  expect(lowpasses[0]).toBeLessThan(400);
  expect(lowpasses).toEqual([...lowpasses].sort((a, b) => a - b));
  expect(lowpasses.at(-1)).toBeCloseTo(normal.lowpass);
});

it("thins out during ramp jumps only", () => {
  const fly = (launchedBy: "ramp" | "jump") =>
    direct({ ...run, skier: { ...run.skier, state: "airborne", launchedBy } }).highpass;
  expect(fly("ramp")).toBeGreaterThan(normal.highpass);
  expect(fly("jump")).toBe(normal.highpass);
});

it("is quiet and muffled in menus, except to set the levels", () => {
  for (const phase of ["menu", "paused"] as const) {
    const menu = direct({ ...run, phase });
    expect(menu.level).toBeLessThan(1);
    expect(menu.lowpass).toBeLessThan(1000);
    const options = direct({ ...run, phase, isOptionsOpen: true });
    expect(options).toMatchObject({ level: 1, lowpass: normal.lowpass });
  }
  expect(direct({ ...run, phase: "gameover" }).layers).toEqual(["pad"]);
});
