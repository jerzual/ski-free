import { expect, it } from "vitest";
import { createTrail, MAX_TRAIL_POINTS } from "./trail";

it("follows the skier with evenly spaced points", () => {
  const { points, record } = createTrail();
  for (let y = 0; y <= 3; y += 0.05) record(0, y, 0, true);
  expect(points.at(-1)!.y).toBeCloseTo(3);
  expect(points.length).toBeGreaterThan(8);
  expect(points.length).toBeLessThan(14);
});

it("adds nothing while the skier stands still", () => {
  const { points, record } = createTrail();
  for (let i = 0; i < 100; i++) record(1, 1, 0, true);
  expect(points).toHaveLength(2);
});

it("leaves the snow untouched under a jump", () => {
  const { points, record } = createTrail();
  for (let y = 0; y < 9; y += 0.1) record(0, y, 0, y < 3 || y > 6);
  const gaps = points.filter(({ isJoined }) => !isJoined);
  expect(gaps.map(({ y }) => Math.round(y))).toEqual([0, 6]);
});

it("forgets the oldest points, and everything on a new run", () => {
  const trail = createTrail();
  for (let y = 0; y < 200; y += 0.1) trail.record(0, y, 0, true);
  expect(trail.points).toHaveLength(MAX_TRAIL_POINTS);
  expect(trail.points.at(-1)!.y).toBeCloseTo(200, 0);
  trail.clear();
  expect(trail.points).toHaveLength(0);
});
