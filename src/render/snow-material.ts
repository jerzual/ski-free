import {
  abs,
  color,
  float,
  floor,
  fract,
  fwidth,
  hash,
  mix,
  mod,
  smoothstep,
  step,
  uniform,
  uv,
  vec2,
} from "three/tsl";
import { type Node, Vector2 } from "three/webgpu";
import { config } from "../game/config";
import { palette } from "./palette";
import { createToonMaterial } from "./toon-material";

/** The pattern repeats after this many units. Every cell size below must divide it. */
const PERIOD = 64;
const PATCH_SIZE = 8;
const SPECK_SIZE = 2;
const RIM_WIDTH = 1.5;
const RIM_STRIPE = 4;

const cellHash = (cell: Node<"vec2">, cellSize: number, salt: number) => {
  const wrapped = mod(cell, PERIOD / cellSize);
  return hash(wrapped.x.add(wrapped.y.mul(PERIOD / cellSize)).add(salt * 4096));
};

/** A hard edge, softened over one pixel to avoid jagged lines. */
const cut = (value: Node<"float">, threshold: number) => {
  const softness = fwidth(value);
  return smoothstep(float(threshold).sub(softness), float(threshold).add(softness), value);
};

function patches(slope: Node<"vec2">) {
  const point = slope.div(PATCH_SIZE);
  const cell = floor(point);
  const blend = smoothstep(0, 1, fract(point));
  const corner = (x: number, y: number) => cellHash(cell.add(vec2(x, y)), PATCH_SIZE, 0);
  const noise = mix(
    mix(corner(0, 0), corner(1, 0), blend.x),
    mix(corner(0, 1), corner(1, 1), blend.x),
    blend.y,
  );
  return cut(noise, 0.58);
}

function specks(slope: Node<"vec2">) {
  const point = slope.div(SPECK_SIZE);
  const cell = floor(point);
  const random = (salt: number) => cellHash(cell, SPECK_SIZE, salt);
  const centre = vec2(random(1), random(2)).mul(0.7).add(0.15);
  const offset = fract(point).sub(centre).mul(SPECK_SIZE);
  // Wider than long: reads as small ridges across the slope.
  const distance = offset.mul(vec2(1, 2.2)).length();
  return float(1)
    .sub(smoothstep(0.13, 0.17, distance))
    .mul(step(0.45, random(3)));
}

/**
 * Cel-shaded snow whose pattern scrolls with the skier. The mesh never moves: `scrollTo` slides
 * the pattern, and wraps it so long runs don't lose precision.
 */
export function createSnowMaterial() {
  const scroll = uniform(new Vector2());
  const position = uv();
  const slope = position.add(scroll);

  const snow = mix(color(palette.snow), color(palette.snowShade), patches(slope));
  const ground = mix(snow, color(palette.snowSpeck), specks(slope));

  const stripes = step(0.5, fract(slope.y.div(RIM_STRIPE)));
  const rim = mix(color(palette.rimLight), color(palette.rimDark), stripes);
  const isRim = cut(abs(position.x), config.framing.drumWidth / 2 - RIM_WIDTH);

  const material = createToonMaterial("white");
  material.colorNode = mix(ground, rim, isRim);

  const wrap = (value: number) => (((value % PERIOD) + PERIOD) % PERIOD) + PERIOD;
  return {
    material,
    scrollTo: (x: number, y: number) => scroll.value.set(wrap(x), wrap(y)),
  };
}
