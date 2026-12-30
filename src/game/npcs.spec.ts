import { describe, expect, it } from "vitest";
import { config } from "./config";
import { createNpcs, isBarking, type NpcKind } from "./npcs";
import type { WorldObject } from "./objects";
import { createRng } from "./rng";
import { createSkier, type Skier } from "./skier";

const dt = config.simulation.stepSeconds;
const { beginner, snowboarder, dog } = config.npcs;
const everyone = ["beginner", "snowboarder", "dog"] as const;

const skierAt = (y: number): Skier => ({ ...createSkier(), y, heading: 0, speed: 10 });

/** Steps until someone of the given kind appears, and returns them. */
function waitFor(kind: NpcKind, seed = "slope") {
  const npcs = createNpcs(createRng(seed));
  const skier = skierAt(config.npcs[kind].startDistance);
  for (let i = 0; i < 3000 / dt; i++) {
    npcs.step(skier, [], dt);
    const npc = npcs.list.find((other) => other.kind === kind);
    if (npc) return { npcs, npc, skier };
  }
  throw new Error(`No ${kind}`);
}

describe("npcs", () => {
  it("introduces them one after the other", () => {
    const kindsBefore = (distance: number) => {
      const npcs = createNpcs(createRng("start"));
      const kinds = new Set<NpcKind>();
      for (let i = 0; i < 900 / dt; i++) {
        npcs.step(skierAt(distance - 1), [], dt);
        for (const { kind } of npcs.list) kinds.add(kind);
      }
      return [...kinds].sort();
    };
    expect(kindsBefore(beginner.startDistance)).toEqual([]);
    expect(kindsBefore(snowboarder.startDistance)).toEqual(["beginner"]);
    expect(kindsBefore(dog.startDistance)).toEqual(["beginner", "snowboarder"]);
  });

  it("shows one dog at most, which stops to bark at the skier", () => {
    const { npcs, npc, skier } = waitFor("dog");
    skier.x = npc.x;
    skier.y = npc.y - 3;
    const { x, y } = npc;
    npcs.step(skier, [], dt);
    expect(isBarking(npc, skier)).toBe(true);
    expect(npc).toMatchObject({ x, y });

    skier.y += 100;
    const dogs = new Set<number>();
    for (let i = 0; i < 900 / dt; i++) {
      npcs.step(skier, [], dt);
      for (const other of npcs.list) if (other.kind === "dog") dogs.add(other.id);
    }
    expect(dogs.size).toBe(0);
  });

  it("brings beginners from below and snowboarders from behind, off the screen", () => {
    for (const kind of ["beginner", "snowboarder"] as const) {
      const { npc, skier } = waitFor(kind);
      expect(npc.y - skier.y).toBeCloseTo(config.npcs[kind].spawnOffset, 0);
    }
  });

  it("sends them left and right at random, always downhill, and never too many", () => {
    for (const kind of ["beginner", "snowboarder"] as const) {
      const { npcs, npc, skier } = waitFor(kind);
      const directions = new Set<number>();
      for (let i = 0; i < 12 / dt; i++) {
        const { y } = npc;
        skier.x = npc.x;
        skier.y = npc.y;
        npcs.step(skier, [], dt);
        expect(npc.y).toBeGreaterThan(y);
        directions.add(Math.sign(npc.heading));
        expect(npcs.list.length).toBeLessThanOrEqual(
          beginner.limit + snowboarder.limit + dog.limit,
        );
      }
      expect([...directions].sort()).toEqual([-1, 1]);
    }
  });

  it("does the same thing again with the same seed", () => {
    const [first, second] = [waitFor("beginner", "again").npc, waitFor("beginner", "again").npc];
    expect(first).toEqual(second);
  });

  it("crashes the skier, once", () => {
    for (const kind of everyone) {
      const { npcs, npc } = waitFor(kind);
      const skier = { ...skierAt(npc.y), x: npc.x };
      npcs.collide({ ...skier, z: 2 });
      expect(npc.state).toBe("riding");
      npcs.collide(skier);
      expect(skier.state).toBe("crashed");
      expect(npc.state).toBe("tumbling");

      const next = { ...skierAt(npc.y), x: npc.x };
      npcs.collide(next);
      expect(next.state).toBe("skiing");
    }
  });

  it("makes them tumble on obstacles, then go on", () => {
    const { npcs, npc, skier } = waitFor("beginner");
    const tree: WorldObject = { id: "tree", kind: "largeTree", variant: 0, x: npc.x, y: npc.y };
    npcs.step(skier, [tree], dt);
    expect(npc.state).toBe("tumbling");
    const { y } = npc;
    for (let i = 0; i < 6 / dt; i++) {
      skier.x = npc.x;
      skier.y = npc.y;
      npcs.step(skier, [tree], dt);
    }
    expect(npc.state).toBe("riding");
    expect(npc.y).toBeGreaterThan(y + 2);
  });
});
