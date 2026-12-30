import { describe, expect, it } from "vitest";
import { config } from "./config";
import type { ObjectKind, WorldObject } from "./objects";
import { addScore, breakCombo, createScoring, findPassed, stepCombo } from "./scoring";
import { createSkier } from "./skier";

const object = (kind: ObjectKind, x: number): WorldObject => ({
  id: `${kind}${x}`,
  kind,
  variant: 0,
  x,
  y: 5,
});
const skier = { ...createSkier(), y: 5.1, heading: 0, speed: 10 };

describe("combos", () => {
  it("raises the multiplier up to its limit, and applies it to the points", () => {
    const scoring = createScoring();
    const points = Array.from({ length: 7 }, () => addScore(scoring, "nearMiss"));
    expect(points).toEqual([10, 20, 30, 40, 50, 50, 50]);
    expect(scoring.score).toBe(250);
  });

  it("ends after a while, or on a crash", () => {
    const scoring = createScoring();
    addScore(scoring, "gate");
    addScore(scoring, "gate");
    stepCombo(scoring, config.scoring.comboWindowSeconds + 0.1);
    expect(addScore(scoring, "gate")).toBe(25);
    addScore(scoring, "gate");
    breakCombo(scoring);
    expect(addScore(scoring, "gate")).toBe(25);
  });

  it("calms the yeti, but never below zero", () => {
    const scoring = createScoring();
    scoring.hungerSeconds = 30;
    addScore(scoring, "trick");
    expect(scoring.hungerSeconds).toBe(30 - config.scoring.events.trick.reliefSeconds);
    for (let i = 0; i < 10; i++) addScore(scoring, "trick");
    expect(scoring.hungerSeconds).toBe(0);
  });
});

describe("findPassed", () => {
  it("scores a gate only when going through it", () => {
    expect(findPassed(createScoring(), skier, 4.9, [object("gate", 1)])).toEqual([
      { event: "gate", x: 1, y: 5 },
    ]);
    expect(findPassed(createScoring(), skier, 4.9, [object("gate", 2)])).toEqual([]);
  });

  it("scores close obstacles at speed only", () => {
    const tree = [object("smallTree", 0.9)];
    expect(findPassed(createScoring(), skier, 4.9, tree)).toMatchObject([{ event: "nearMiss" }]);
    expect(findPassed(createScoring(), { ...skier, speed: 3 }, 4.9, tree)).toEqual([]);
    expect(findPassed(createScoring(), skier, 4.9, [object("smallTree", 2)])).toEqual([]);
    expect(findPassed(createScoring(), { ...skier, invulnerableSeconds: 0.5 }, 4.9, tree)).toEqual(
      [],
    );
  });

  it("scores rocks and stumps flown over, but not next to", () => {
    const flying = { ...skier, z: 1 };
    const over = [object("rock", 0), object("stump", 0.5)];
    expect(findPassed(createScoring(), flying, 4.9, over)).toMatchObject([
      { event: "hop" },
      { event: "hop" },
    ]);
    expect(findPassed(createScoring(), flying, 4.9, [object("rock", 1)])).toEqual([]);
  });

  it("does not score objects not passed yet", () => {
    expect(findPassed(createScoring(), { ...skier, y: 4.8 }, 4.7, [object("gate", 0)])).toEqual([]);
  });

  it("scores each object once", () => {
    const scoring = createScoring();
    expect(findPassed(scoring, skier, 4.9, [object("gate", 0)])).toHaveLength(1);
    expect(findPassed(scoring, skier, 4.9, [object("gate", 0)])).toHaveLength(0);
  });
});
