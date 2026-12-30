import { describe, expect, it } from "vitest";
import { config } from "./config";
import { createNpcs, type NpcKind } from "./npcs";
import type { WorldObject } from "./objects";
import { createRng } from "./rng";
import { createSkier, type Skier } from "./skier";

const dt = config.simulation.stepSeconds;
const { startDistance, beginner, snowboarder } = config.npcs;

const skierAt = (y: number): Skier => ({ ...createSkier(), y, heading: 0, speed: 10 });

/** Steps until someone of the given kind appears, and returns them. */
function waitFor(kind: NpcKind, seed = "slope") {
  const npcs = createNpcs(createRng(seed));
  const skier = skierAt(startDistance);
  for (let i = 0; i < 200 / dt; i++) {
    npcs.step(skier, [], dt);
    const npc = npcs.list.find((other) => other.kind === kind);
    if (npc) return { npcs, npc, skier };
  }
  throw new Error(`No ${kind}`);
}

describe("npcs", () => {
  it("leaves the start of the slope empty", () => {
    const npcs = createNpcs(createRng("start"));
    for (let i = 0; i < 120 / dt; i++) npcs.step(skierAt(startDistance - 1), [], dt);
    expect(npcs.list).toHaveLength(0);
  });

  it("brings beginners from below and snowboarders from behind, off the screen", () => {
    expect(waitFor("beginner").npc.y - startDistance).toBeCloseTo(beginner.spawnOffset, 0);
    expect(waitFor("snowboarder").npc.y - startDistance).toBeCloseTo(snowboarder.spawnOffset, 0);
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
        expect(npcs.list.length).toBeLessThanOrEqual(beginner.limit + snowboarder.limit);
      }
      expect([...directions].sort()).toEqual([-1, 1]);
    }
  });

  it("does the same thing again with the same seed", () => {
    const [first, second] = [waitFor("beginner", "again").npc, waitFor("beginner", "again").npc];
    expect(first).toEqual(second);
  });

  it("crashes the skier, once", () => {
    for (const kind of ["beginner", "snowboarder"] as const) {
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
