import { describe, expect, it } from "vitest";
import { config } from "./config";
import { createRng } from "./rng";
import { createScoring } from "./scoring";
import { createSkier, type Skier } from "./skier";
import { attackRisk, createYeti, stepYeti, type Yeti } from "./yeti";

const dt = config.simulation.stepSeconds;

it("takes no risk during the grace period, then more and more up to a limit", () => {
  const { graceSeconds, rampSeconds, maxRiskPerSecond } = config.yeti;
  expect(attackRisk(graceSeconds)).toBe(0);
  expect(attackRisk(40)).toBeGreaterThan(attackRisk(30));
  expect(attackRisk(graceSeconds + rampSeconds)).toBeCloseTo(maxRiskPerSecond);
  expect(attackRisk(1000)).toBeCloseTo(maxRiskPerSecond);
});

it("always ends up attacking a player who never scores", () => {
  const times = Array.from({ length: 40 }, (_, i) => {
    const yeti = createYeti();
    const scoring = createScoring();
    const rng = createRng(`attack-${i}`);
    let seconds = 0;
    while (!stepYeti(yeti, createSkier(), scoring, rng, dt)) seconds += dt;
    return seconds;
  });
  expect(Math.min(...times)).toBeGreaterThan(15);
  expect(Math.max(...times)).toBeLessThan(150);
});

describe("chase", () => {
  function chase(speed: number, yeti: Partial<Yeti> = {}, skier: Partial<Skier> = {}) {
    const prey = { ...createSkier(), speed, ...skier };
    const chaser: Yeti = {
      ...createYeti(),
      state: "chasing",
      chases: 1,
      y: -config.yeti.spawnDistance,
      ...yeti,
    };
    const scoring = { ...createScoring(), hungerSeconds: 60 };
    for (let i = 0; i < 20 / dt; i++) {
      prey.y += speed * dt;
      const event = stepYeti(chaser, prey, scoring, createRng("chase"), dt);
      if (event) return { event, scoring, prey };
    }
    return { event: null, scoring, prey };
  }

  it("can be escaped at full speed, which halves the hunger", () => {
    const { event, scoring } = chase(config.skier.maxSpeed);
    expect(event).toBe("yetiLeaves");
    expect(scoring.hungerSeconds).toBe(30);
  });

  it("never gives up while it can be seen", () => {
    const yetiSpeed = config.skier.maxSpeed * config.yeti.speedRatio;
    const closeBehind = { y: 5 - config.yeti.spawnDistance };
    expect(chase(yetiSpeed, closeBehind).event).toBeNull();
    expect(chase(yetiSpeed + 1, closeBehind).event).toBe("yetiLeaves");
  });

  it("catches a skier who stops", () => {
    const { event, prey } = chase(0);
    expect(event).toBe("eaten");
    expect(prey.state).toBe("eaten");
  });

  it("ends up too fast for anyone", () => {
    expect(chase(config.skier.maxSpeed, { chases: 14 }).event).toBe("eaten");
  });

  it("can't catch a skier in the air", () => {
    expect(chase(0, {}, { z: 2 }).event).toBeNull();
  });
});
