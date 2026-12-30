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
  /** Skis: 0 lies flat on the slope, 1 follows the legs. */
  skiLift: number;
  /** Lowers the body by bending the knees, in units. */
  crouch: number;
  /** Tips the whole skier backwards. */
  fall: number;
}

export type PoseInput = Pick<Skier, "state" | "heading" | "speed" | "trickSeconds">;

const glide: SkierPose = {
  body: 0.25,
  head: -0.35,
  armForward: 0.2,
  armOut: 0.35,
  elbow: 0.9,
  legOut: 0.06,
  skiLift: 0,
  crouch: 0.04,
  fall: 0,
};
/** Straight down, to gain speed. */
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
const crash: SkierPose = {
  ...glide,
  body: 0.5,
  armForward: 0,
  armOut: 1.5,
  elbow: 0.7,
  legOut: 0.5,
  skiLift: 1,
  fall: 1.1,
};

function mix(from: SkierPose, to: SkierPose, amount: number): SkierPose {
  const mixed = { ...from };
  for (const key of Object.keys(from) as (keyof SkierPose)[]) {
    mixed[key] = from[key] + (to[key] - from[key]) * amount;
  }
  return mixed;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The pose to reach. The model gets there smoothly. */
export function skierPose({ state, heading, speed, trickSeconds }: PoseInput): SkierPose {
  if (state === "crashed" || state === "eaten") return crash;
  if (state === "airborne") return trickSeconds > 0 ? trick : jump;

  const { maxSpeed, tuckExtraSpeed } = config.skier;
  const sideways = clamp((Math.abs(heading) - 0.8) / 0.6);
  if (sideways > 0) return mix(glide, brake, sideways);
  return mix(glide, tuck, clamp((speed - maxSpeed) / tuckExtraSpeed));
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
