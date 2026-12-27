import { describe, expect, it } from "vitest";
import { config } from "./config";
import { objectRules, type WorldObject } from "./objects";
import { createWorld, generateChunk } from "./world";

function area(seed: string, left: number, top: number, columns: number, rows: number) {
  const objects: WorldObject[] = [];
  for (let y = top; y < top + rows; y++) {
    for (let x = left; x < left + columns; x++) objects.push(...generateChunk(seed, x, y));
  }
  return objects;
}

const byId = (a: WorldObject, b: WorldObject) => a.id.localeCompare(b.id);

describe("generateChunk", () => {
  it("gives the same slope for the same seed, and another one for another seed", () => {
    expect(area("yeti", -2, 0, 4, 4)).toEqual(area("yeti", -2, 0, 4, 4));
    expect(area("yeti", -2, 0, 4, 4)).not.toEqual(area("alps", -2, 0, 4, 4));
  });

  it("keeps the start area clear", () => {
    for (let i = 0; i < 30; i++) {
      for (const { x, y } of area(`seed-${i}`, -1, -1, 2, 3)) {
        expect(Math.hypot(x, y - 4)).toBeGreaterThanOrEqual(config.world.startClearRadius);
      }
    }
  });

  it("keeps objects apart, across chunks too", () => {
    const objects = area("spacing", -3, 90, 6, 6);
    expect(objects.length).toBeGreaterThan(50);
    for (const a of objects) {
      for (const b of objects) {
        if (a === b) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(config.world.minSpacing);
      }
    }
  });

  it("keeps trees out of the landing area of ramps", () => {
    const objects = area("ramps", -8, 0, 16, 20);
    const ramps = objects.filter(({ kind }) => kind === "ramp");
    expect(ramps.length).toBeGreaterThan(5);
    for (const ramp of ramps) {
      const trees = objects.filter(
        ({ kind, x, y }) =>
          (kind === "smallTree" || kind === "largeTree") &&
          y > ramp.y &&
          y < ramp.y + config.world.landingLength &&
          Math.abs(x - ramp.x) < config.world.landingHalfWidth,
      );
      expect(trees).toEqual([]);
    }
  });

  it("gets denser with distance", () => {
    expect(area("dense", -8, 95, 16, 10).length).toBeGreaterThan(
      area("dense", -8, 1, 16, 10).length * 1.3,
    );
  });

  it("generates every kind of object", () => {
    const kinds = new Set(area("kinds", -8, 0, 16, 20).map(({ kind }) => kind));
    expect([...kinds].sort()).toEqual(Object.keys(objectRules).sort());
  });
});

describe("createWorld", () => {
  it("gives the same objects whatever the route", () => {
    const direct = createWorld("route");
    direct.update(200, 400);

    const detour = createWorld("route");
    for (let i = 0; i <= 100; i++) detour.update(Math.sin(i) * 300, i * 6);
    detour.update(200, 400);

    expect([...direct.objects].sort(byId)).toEqual([...detour.objects].sort(byId));
  });

  it("does not grow during a long run", () => {
    const world = createWorld("long");
    let most = 0;
    for (let y = 0; y < 3000; y += 8) {
      world.update(0, y);
      most = Math.max(most, world.objects.length);
    }
    expect(most).toBeLessThan(400);
  });
});
