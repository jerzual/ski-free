import { expect, it } from "vitest";
import { config } from "../../game/config";
import { createSkier } from "../../game/skier";
import { flipAngle, kneeAngle, skierPose } from "./skier-pose";

const { maxSpeed, tuckExtraSpeed, trickSeconds } = config.skier;
const skier = { ...createSkier(), heading: 0, speed: maxSpeed };

it("crouches as the extra speed builds up", () => {
  const speeds = [0, 0.5, 1].map((share) => maxSpeed + tuckExtraSpeed * share);
  const crouches = speeds.map((speed) => skierPose({ ...skier, speed }).crouch);
  expect(crouches).toEqual([...crouches].sort((a, b) => a - b));
  expect(crouches[2]).toBeGreaterThan(crouches[0]!);
});

it("poses the same way on both sides", () => {
  expect(skierPose({ ...skier, heading: 1.4 })).toEqual(skierPose({ ...skier, heading: -1.4 }));
});

it("makes one full turn during a trick", () => {
  const airborne = { ...skier, state: "airborne" as const };
  expect(flipAngle({ ...airborne, trickSeconds })).toBe(0);
  expect(flipAngle({ ...airborne, trickSeconds: trickSeconds / 2 })).toBeCloseTo(Math.PI);
  expect(flipAngle({ ...airborne, trickSeconds: 0 })).toBe(0);
});

it("bends the knees by as much as the hips go down", () => {
  const legLength = 0.6;
  expect(kneeAngle(0, legLength)).toBe(0);
  expect(legLength * Math.cos(kneeAngle(0.2, legLength))).toBeCloseTo(legLength - 0.2);
});
