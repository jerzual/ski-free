export type ObjectKind = "smallTree" | "largeTree" | "rock" | "stump" | "bump" | "ramp" | "gate";

export interface ObjectRules {
  /** `solid` crashes the skier, `bump` and `ramp` launch them, `gate` scores when passed. */
  effect: "solid" | "bump" | "ramp" | "gate";
  /** Half size of the footprint on the slope, in units. */
  halfWidth: number;
  halfDepth: number;
  /** A skier above this height passes over it. */
  height: number;
  /** Relative chance of being generated. */
  weight: number;
  /** Number of different looks. */
  variants: number;
}

/** Footprints are smaller than the sprites, so that brushing past branches is forgiven. */
export const objectRules: Record<ObjectKind, ObjectRules> = {
  smallTree: {
    effect: "solid",
    halfWidth: 0.4,
    halfDepth: 0.2,
    height: Infinity,
    weight: 48,
    variants: 4,
  },
  largeTree: {
    effect: "solid",
    halfWidth: 0.45,
    halfDepth: 0.25,
    height: Infinity,
    weight: 18,
    variants: 1,
  },
  rock: {
    effect: "solid",
    halfWidth: 0.6,
    halfDepth: 0.2,
    height: 0.4,
    weight: 12,
    variants: 1,
  },
  stump: {
    effect: "solid",
    halfWidth: 0.4,
    halfDepth: 0.2,
    height: 0.4,
    weight: 8,
    variants: 1,
  },
  bump: {
    effect: "bump",
    halfWidth: 0.5,
    halfDepth: 0.2,
    height: 0.2,
    weight: 9,
    variants: 2,
  },
  ramp: {
    effect: "ramp",
    halfWidth: 1,
    halfDepth: 0.25,
    height: 0.3,
    weight: 5,
    variants: 1,
  },
  gate: {
    effect: "gate",
    halfWidth: 1.6,
    halfDepth: 0,
    height: Infinity,
    weight: 6,
    variants: 1,
  },
};

export interface WorldObject {
  /** Unique, and the same every time this seed is played. */
  id: string;
  kind: ObjectKind;
  variant: number;
  x: number;
  y: number;
}
