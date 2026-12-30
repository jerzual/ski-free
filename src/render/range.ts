import { ShapeUtils, Vector2 } from "three/webgpu";
import type { Rng } from "../game/rng";

/** Distances are in half screen heights: y goes from -1, at the bottom of the screen, to 1. */
export interface RangeShape {
  /** Heights between which the peaks and valleys are picked. */
  peaks: readonly [number, number];
  valleys: readonly [number, number];
  /** Average distance between two peaks. */
  spacing: number;
  /** Share of each peak covered by snow. */
  snow: number;
}

type Point = readonly [x: number, y: number];
export type RangeTone = "lit" | "shaded" | "snowLit" | "snowShaded";

/** A range repeats after this distance, so it can scroll forever. */
export const RANGE_PERIOD = 6;
/** Ranges are cut below the bottom of the screen. */
const BASE = -1.5;

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/**
 * One period of a low-poly mountain range, lit from the left like the rest of the world. Each peak
 * has a lit side and a shaded one, both with a jagged snow cap.
 */
export function createRange(
  rng: Pick<Rng, "range">,
  { peaks, valleys, spacing, snow }: RangeShape,
): { tone: RangeTone; triangles: Point[] }[] {
  const count = Math.round(RANGE_PERIOD / spacing);
  const step = RANGE_PERIOD / count;
  const tops = Array.from({ length: count }, (_, i): Point => [
    (i + 0.5 + rng.range(-0.2, 0.2)) * step,
    rng.range(...peaks),
  ]);
  const lows = Array.from({ length: count }, (_, i): Point => [
    (i + rng.range(-0.15, 0.15)) * step,
    rng.range(...valleys),
  ]);
  // The last valley is the first one of the next period.
  lows.push([lows[0]![0] + RANGE_PERIOD, lows[0]![1]]);

  const faces: { tone: RangeTone; triangles: Point[] }[] = [];
  const addFace = (tone: RangeTone, outline: Point[]) => {
    const contour = outline.map(([x, y]) => new Vector2(x, y));
    const triangles = ShapeUtils.triangulateShape(contour, []).flat();
    faces.push({ tone, triangles: triangles.map((index) => outline[index!]!) });
  };

  tops.forEach((top, i) => {
    const left = lows[i]!;
    const right = lows[i + 1]!;
    const height = top[1] - Math.max(left[1], right[1]);
    // The crooked line that separates the two sides.
    const upper: Point = [top[0] + 0.12 * height, top[1] - 0.45 * height];
    const lower: Point = [top[0] - 0.05 * height, top[1] - height];
    const foot: Point = [top[0] + 0.1 * height, BASE];
    addFace("lit", [[left[0], BASE], left, top, upper, lower, foot]);
    addFace("shaded", [foot, lower, upper, top, right, [right[0], BASE]]);

    const crest = mix(top, upper, Math.min(1, snow * 2));
    for (const [tone, valley] of [
      ["snowLit", left],
      ["snowShaded", right],
    ] as const) {
      const edge = mix(top, valley, snow);
      addFace(tone, [
        top,
        edge,
        mix(mix(edge, crest, 0.3), top, 0.3),
        mix(mix(edge, crest, 0.6), top, -0.25),
        mix(mix(edge, crest, 0.8), top, 0.2),
        crest,
      ]);
    }
  });
  return faces;
}
