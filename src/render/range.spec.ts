import { expect, it } from "vitest";
import { createRng } from "../game/rng";
import { createRange, RANGE_PERIOD } from "./range";

const shape = { peaks: [0.4, 0.6], valleys: [0, 0.2], spacing: 0.6, snow: 0.3 } as const;

/** Total area of the faces, in a band of heights where the range has no gap. */
function area(tones: string[]) {
  let total = 0;
  for (const { tone, triangles } of createRange(createRng("alps"), shape)) {
    if (!tones.includes(tone)) continue;
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!];
      total += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    }
  }
  return total;
}

it("fills a whole period without gaps or overlaps", () => {
  const xs = createRange(createRng("alps"), shape).flatMap(({ triangles }) =>
    triangles.map(([x]) => x),
  );
  expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(RANGE_PERIOD);
  // Between the area under the lowest valleys and the one under the highest peaks.
  expect(area(["lit", "shaded"])).toBeGreaterThan(RANGE_PERIOD * 1.5);
  expect(area(["lit", "shaded"])).toBeLessThan(RANGE_PERIOD * 2.1);
});

it("only covers the top of the peaks with snow", () => {
  const snow = area(["snowLit", "snowShaded"]);
  expect(snow).toBeGreaterThan(0);
  expect(snow).toBeLessThan(area(["lit", "shaded"]) * 0.1);
});
