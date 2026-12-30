import { config } from "../../game/config";
import type { Skier } from "../../game/skier";

/** Angles in radians. For the parts that go in pairs, the values are for the left one. */
export interface SkierPose {
  /** Forward lean of the torso, and of the head to keep looking ahead. */
  body: number;
  head: number;
  /** Arms: forward, and away from the body. */
  armForward: number;
  armOut: number;
  elbow: number;
  /** Legs apart. */
  legOut: number;
  /** Tips of the skis turned inwards. */
  plough: number;
  /** Torso, and head on top of it, turned to the left of the character. */
  twist: number;
  look: number;
  /** Skis: 0 lies flat on the slope, 1 follows the legs. */
  skiLift: number;
  /** Lowers the body by bending the knees, in units. */
  crouch: number;
  /** Tips the whole skier backwards. */
  fall: number;
}

export type PoseInput = Pick<
  Skier,
  "state" | "heading" | "speed" | "trickSeconds" | "crashSeconds"
> & {
  /** Time spent in the hands of the yeti. */
  eatenSeconds?: number;
};

export const glide: SkierPose = {
  body: 0.25,
  head: -0.35,
  armForward: 0.2,
  armOut: 0.35,
  elbow: 0.9,
  legOut: 0.06,
  plough: 0,
  twist: 0,
  look: 0,
  skiLift: 0,
  crouch: 0.04,
  fall: 0,
};
/** Straight down, while gaining speed and at top speed. */
const tuck: SkierPose = {
  ...glide,
  body: 0.9,
  head: -0.95,
  armForward: 0.7,
  elbow: 1.5,
  crouch: 0.22,
};
const brake: SkierPose = { ...glide, body: 0.1, armOut: 0.8, elbow: 0.6, crouch: 0.12 };
const jump: SkierPose = {
  ...glide,
  body: 0,
  head: 0,
  armOut: 1.9,
  elbow: 0.4,
  legOut: 0.5,
  skiLift: 0.7,
  crouch: 0.03,
};
const trick: SkierPose = {
  ...glide,
  body: 0.8,
  armForward: 0.9,
  elbow: 1.2,
  skiLift: 1,
  crouch: 0.26,
};
/** On the back, skis up. */
const slide: SkierPose = {
  ...glide,
  body: 0.5,
  armForward: 0,
  armOut: 1.5,
  elbow: 0.7,
  legOut: 0.5,
  skiLift: 1,
  fall: 1.1,
};
/** In the snow, once stopped. */
export const sit: SkierPose = {
  ...slide,
  body: 0.75,
  armForward: -0.5,
  armOut: 0.7,
  elbow: 0.2,
  legOut: 0.35,
  fall: 0.85,
};

function mix(from: SkierPose, to: SkierPose, amount: number): SkierPose {
  const mixed = { ...from };
  for (const key of Object.keys(from) as (keyof SkierPose)[]) {
    mixed[key] = from[key] + (to[key] - from[key]) * amount;
  }
  return mixed;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Speed at which the skier is fully in a tuck, or in the middle of a slide. */
const FULL_POSE_SPEED = 3;
/** Time taken to get up at the end of a crash. */
const GET_UP_SECONDS = 0.45;

function crashPose({ speed, crashSeconds }: PoseInput): SkierPose {
  if (crashSeconds < GET_UP_SECONDS) return glide;
  // Arms wave during the slide, then the skier sits still.
  const pose = mix(sit, slide, clamp(speed / FULL_POSE_SPEED));
  pose.armOut += Math.sin(crashSeconds * 16) * 0.06 * speed;
  return pose;
}

/** Arms and legs all over the place. */
function panicPose(seconds: number): SkierPose {
  return {
    ...jump,
    skiLift: 1,
    head: -0.2,
    armOut: 1.7 + Math.sin(seconds * 23) * 0.6,
    legOut: 0.4 + Math.sin(seconds * 17) * 0.2,
    crouch: 0.1 + Math.sin(seconds * 19) * 0.09,
  };
}

/** The pose to reach. The model gets there smoothly. */
export function skierPose(skier: PoseInput): SkierPose {
  const { state, heading, speed, trickSeconds } = skier;
  if (state === "eaten") return panicPose(skier.eatenSeconds ?? 0);
  if (state === "crashed") return crashPose(skier);
  if (state === "airborne") return trickSeconds > 0 ? trick : jump;

  const angle = Math.abs(heading);
  const sideways = clamp((angle - 0.8) / 0.6);
  if (sideways > 0) return mix(glide, brake, sideways);
  // Same angle as the extra speed in the game, and complete halfway.
  const tuckAngle = (config.skier.tuckDegrees * Math.PI) / 180;
  const straight = clamp(2 - (2 * angle) / tuckAngle);
  return mix(glide, tuck, straight * clamp(speed / FULL_POSE_SPEED));
}

/** Angle of the flip, from 0 to a full turn. */
export function flipAngle({ state, trickSeconds }: PoseInput): number {
  if (state !== "airborne" || trickSeconds <= 0) return 0;
  return (1 - trickSeconds / config.skier.trickSeconds) * Math.PI * 2;
}

/** Bend of each half of the leg, from the vertical, to lower the hips while the feet stay put. */
export function kneeAngle(crouch: number, legLength: number): number {
  return Math.acos(clamp(1 - crouch / legLength));
}
