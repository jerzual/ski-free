import { expect, it } from "vitest";
import { beginnerPose, dogPose, snowboarderPose } from "./npc-pose";

const times = Array.from({ length: 60 }, (_, i) => i / 20);

it("keeps the skis of beginners in a V, except in a fall", () => {
  for (const seconds of times) expect(beginnerPose(seconds, false).plough).toBeGreaterThan(0.2);
  expect(beginnerPose(1, true).plough).toBe(0);
});

it("makes snowboarders look ahead, whatever side goes first", () => {
  const left = snowboarderPose(1, 0.5, false);
  const right = snowboarderPose(-1, 0.5, false);
  expect(left.twist + left.look).toBeCloseTo(-right.twist - right.look);
  expect(left.crouch).toBe(right.crouch);
});

it("only opens the mouth of the dog wide to bark, sitting", () => {
  const widest = (isBarking: boolean) =>
    Math.max(...times.map((seconds) => dogPose(seconds, isBarking).jaw));
  expect(widest(true)).toBeGreaterThan(widest(false) * 2);
  expect(dogPose(0, true).sit).toBe(1);
  expect(dogPose(0, false).sit).toBe(0);
});
