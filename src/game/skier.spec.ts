import { expect, it } from "vitest";
import { config } from "./config";
import { createSkier, stepSkier } from "./skier";

function run(heading: number, seconds: number, skier = createSkier()) {
  for (let i = 0; i < seconds * 60; i++) stepSkier(skier, { heading, jump: false }, 1 / 60);
  return skier;
}

const { maxSpeed, tuckExtraSpeed } = config.skier;

it("reaches full speed downhill, then slowly gains more when going straight", () => {
  const skier = run(0, 2);
  expect(skier.speed).toBeGreaterThan(maxSpeed);
  expect(skier.speed).toBeLessThan(maxSpeed + tuckExtraSpeed / 2);
  run(0, 5, skier);
  expect(skier.speed).toBeCloseTo(maxSpeed + tuckExtraSpeed);
});

it("loses the extra speed when turning", () => {
  const skier = run(0, 7);
  run(0.5, 1, skier);
  expect(skier.speed).toBeCloseTo(maxSpeed * Math.cos(0.5), 1);
});

it("goes slower at an angle", () => {
  const skier = run(Math.PI / 3, 5);
  expect(skier.speed).toBeCloseTo(config.skier.maxSpeed / 2);
  expect(skier.x).toBeGreaterThan(0);
});

it("brakes to a stop on both sides, and can start again", () => {
  for (const side of [-1, 1]) {
    const skier = run(0, 3);
    run((side * Math.PI) / 2, 2, skier);
    expect(skier.speed).toBeCloseTo(0);
    run(0, 3, skier);
    expect(skier.speed).toBeGreaterThanOrEqual(maxSpeed);
  }
});

it("mirrors left and right exactly", () => {
  const left = run(-0.7, 2, run(0, 1));
  const right = run(0.7, 2, run(0, 1));
  const start = run(0, 1).x;
  expect(right.y).toBeCloseTo(left.y);
  expect(right.x - start).toBeCloseTo(start - left.x);
});

it("never moves uphill", () => {
  const skier = createSkier();
  let y = 0;
  for (let i = 0; i < 1200; i++) {
    stepSkier(skier, { heading: Math.sin(i / 20) * (Math.PI / 2), jump: false }, 1 / 60);
    expect(skier.y).toBeGreaterThanOrEqual(y);
    y = skier.y;
  }
});
