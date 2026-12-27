import { createRng } from "./rng";

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth seeded noise in [0, 1), varying over about one unit. */
export function noise(seed: string, x: number, y: number): number {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  const corner = (dx: number, dy: number) =>
    createRng(seed, "noise", cellX + dx, cellY + dy).next();
  const blendX = smooth(x - cellX);
  return mix(
    mix(corner(0, 0), corner(1, 0), blendX),
    mix(corner(0, 1), corner(1, 1), blendX),
    smooth(y - cellY),
  );
}
