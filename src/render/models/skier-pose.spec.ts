import { expect, it } from "vitest";
import { config } from "../../game/config";
import { createSkier } from "../../game/skier";
import { flipAngle, kneeAngle, skierPose } from "./skier-pose";

const { maxSpeed, trickSeconds } = config.skier;
const skier = { ...createSkier(), heading: 0, speed: maxSpeed };

it("tucks while gaining speed straight down, not when turning or stopped", () => {
  const crouchAt = (heading: number, speed: number) =>
    skierPose({ ...skier, heading, speed }).crouch;
  const upright = crouchAt(0, 0);
  expect(crouchAt(0, maxSpeed / 2)).toBeGreaterThan(upright);
  expect(crouchAt(0.1, maxSpeed)).toBeGreaterThan(upright);
  expect(crouchAt(0.5, maxSpeed)).toBe(upright);
});

it("gets up at the end of a crash", () => {
  const crashed = { ...skier, state: "crashed" as const, speed: 0 };
  expect(skierPose({ ...crashed, crashSeconds: 1 }).fall).toBeGreaterThan(0.5);
  expect(skierPose({ ...crashed, crashSeconds: 0.1 }).fall).toBe(0);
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
