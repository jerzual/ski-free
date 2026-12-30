import { describe, expect, it } from "vitest";
import { collide } from "./collisions";
import { config } from "./config";
import type { ObjectKind, WorldObject } from "./objects";
import { createRun } from "./run";
import { createSkier, type Skier, stepSkier } from "./skier";

const dt = config.simulation.stepSeconds;
const at = (kind: ObjectKind, y: number): WorldObject => ({
  id: `${kind}-${y}`,
  kind,
  variant: 0,
  x: 0,
  y,
});

function fullSpeed(): Skier {
  return { ...createSkier(), heading: 0, speed: config.skier.maxSpeed };
}

/** Skis straight down through the objects. Jumps when reaching `jumpAt`. */
function ski(skier: Skier, objects: WorldObject[], seconds: number, jumpAt = Infinity) {
  const states = new Set<Skier["state"]>();
  let highest = 0;
  let hasJumped = false;
  for (let i = 0; i < seconds / dt; i++) {
    const jump: boolean = !hasJumped && skier.y >= jumpAt;
    hasJumped ||= jump;
    stepSkier(skier, { heading: 0, jump }, dt);
    collide(skier, objects);
    states.add(skier.state);
    highest = Math.max(highest, skier.z);
  }
  return { states, highest };
}

describe("collisions", () => {
  it("crashes on obstacles, then leaves without crashing on the same one", () => {
    const skier = fullSpeed();
    ski(skier, [at("rock", 5)], 2);
    expect(skier).toMatchObject({ state: "crashed", speed: 0 });

    let crashes = 0;
    let wasCrashed = true;
    for (let i = 0; i < 4 / dt; i++) {
      stepSkier(skier, { heading: 0, jump: false }, dt);
      collide(skier, [at("rock", 5)]);
      const isCrashed = skier.state === "crashed";
      if (isCrashed && !wasCrashed) crashes++;
      wasCrashed = isCrashed;
    }
    expect(crashes).toBe(0);
    expect(skier.y).toBeGreaterThan(10);
  });

  it("slides to a stop after a crash, slower and slower", () => {
    const skier = fullSpeed();
    const rock = { ...at("rock", 5), x: 0.3 };
    ski(skier, [rock], 0.5);
    expect(skier.state).toBe("crashed");
    const speeds = [skier.speed];
    for (let i = 0; i < 4; i++) {
      ski(skier, [rock], 0.25);
      speeds.push(skier.speed);
    }
    expect(speeds).toEqual([...speeds].sort((a, b) => b - a));
    expect(skier.y).toBeGreaterThan(7);
    // Away from the obstacle.
    expect(skier.x).toBeLessThan(0);
  });

  it("slides for less time than the crash lasts, even at top speed", () => {
    const { maxSpeed, tuckExtraSpeed, crashSpeedKept, slideBraking, crashSeconds } = config.skier;
    const slide = ((maxSpeed + tuckExtraSpeed) * crashSpeedKept) / slideBraking;
    expect(slide).toBeLessThan(crashSeconds - 0.3);
  });

  it("stops sliding on the next obstacle", () => {
    const skier = fullSpeed();
    ski(skier, [at("rock", 5), at("largeTree", 7)], 1.2);
    expect(skier).toMatchObject({ state: "crashed", speed: 0 });
    expect(skier.y).toBeLessThan(7);
  });

  it("does not crash again when waiting on the obstacle", () => {
    const skier = fullSpeed();
    ski(skier, [at("smallTree", 5)], 1);
    for (let i = 0; i < 6 / dt; i++) {
      stepSkier(skier, { heading: Math.PI / 2, jump: false }, dt);
      collide(skier, [at("smallTree", 5)]);
    }
    expect(skier.state).toBe("skiing");
  });

  it("jumps over rocks and stumps, but not over trees", () => {
    for (const kind of ["rock", "stump"] as const) {
      expect(ski(fullSpeed(), [at(kind, 5)], 1, 2).states).not.toContain("crashed");
    }
    for (const kind of ["smallTree", "largeTree"] as const) {
      expect(ski(fullSpeed(), [at(kind, 5)], 1, 2).states).toContain("crashed");
    }
  });

  it("flies off ramps, and lands within the area kept clear", () => {
    const skier = fullSpeed();
    const { states, highest } = ski(skier, [at("ramp", 1)], 0.5);
    expect(states).toContain("airborne");
    expect(highest).toBeGreaterThan(1.5);
    while (skier.state === "airborne") ski(skier, [], dt);
    expect(skier.y - 1).toBeLessThan(config.world.landingLength);
  });

  it("only hops on bumps, and loses some speed", () => {
    const skier = fullSpeed();
    const { highest } = ski(skier, [at("bump", 1)], 0.2);
    expect(highest).toBeGreaterThan(0);
    expect(highest).toBeLessThan(0.5);
    expect(skier.speed).toBeLessThan(config.skier.maxSpeed);
  });
});

describe("createRun", () => {
  /** A scripted player, zigzagging and jumping. */
  function play(seed: string, seconds: number) {
    const run = createRun(seed);
    let crashes = 0;
    for (let i = 0; i < seconds / dt; i++) {
      const before = run.skier.state;
      run.step({ heading: Math.sin(i / 90), jump: i % 200 === 0 });
      if (run.skier.state === "crashed" && before !== "crashed") crashes++;
    }
    return { skier: run.skier, crashes };
  }

  it("replays exactly the same run for the same seed and inputs", () => {
    expect(play("replay", 60)).toEqual(play("replay", 60));
    expect(play("replay", 60)).not.toEqual(play("other", 60));
  });

  it("is dangerous but passable for a player who doesn't look", () => {
    const { skier, crashes } = play("blind", 120);
    expect(crashes).toBeGreaterThan(2);
    expect(skier.y).toBeGreaterThan(200);
  });

  it("ends with the skier eaten when they don't move", () => {
    const run = createRun("lazy");
    const types = new Set<string>();
    for (let i = 0; i < 400 / dt && !run.isOver; i++) {
      for (const { type } of run.step({ heading: Math.PI / 2, jump: false })) types.add(type);
    }
    expect(run.isOver).toBe(true);
    expect(run.skier.state).toBe("eaten");
    expect([...types]).toEqual(["yetiComes", "eaten", "burp"]);
  });
});

describe("tricks", () => {
  function fly(trickAt: number) {
    const skier = fullSpeed();
    ski(skier, [at("ramp", 0.1)], dt);
    expect(skier.launchedBy).toBe("ramp");
    for (let i = 0; skier.state === "airborne"; i++) {
      stepSkier(skier, { heading: 0, jump: i === Math.round(trickAt / dt) }, dt);
    }
    return skier;
  }

  it("lands a trick started early enough", () => {
    expect(fly(0.2)).toMatchObject({ state: "skiing", hasTrick: true });
  });

  it("crashes when landing in the middle of a trick", () => {
    expect(fly(0.9).state).toBe("crashed");
  });
});
