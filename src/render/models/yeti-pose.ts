import { config } from "../../game/config";
import type { Yeti } from "../../game/yeti";

/** Angles in radians. */
export interface YetiPose {
  /** Forward lean. */
  body: number;
  /** Negative looks up. */
  head: number;
  /** How far the mouth opens. */
  jaw: number;
  /** Width of the belly, compared to normal. */
  belly: number;
  /** Lowers the body by bending the knees, in units. */
  crouch: number;
  /** Height above the ground, in units. */
  hop: number;
  /** For each side, left then right. */
  armForward: [number, number];
  /** Negative brings the hands together. */
  armOut: [number, number];
  elbow: [number, number];
  legForward: [number, number];
  knee: [number, number];
}

/** Where the skier is held during the meal. Distances are in units, from the feet of the yeti. */
export interface Held {
  /** Middle of the skier. */
  height: number;
  forward: number;
  side: number;
  /** 0 is upright, 0.5 is lying sideways with the head on the left of the screen. */
  turn: number;
}

const { eatSeconds, burpSeconds } = config.yeti;

/** Moments of the meal, in seconds. The burp is part of the game rules. */
const GRABBED = 0.35;
const LIFTED = 0.95;
/** The head, the body, the legs, then the skis. */
export const BITES = [1.4, 1.9, 2.4, 2.85] as const;
const LAST_BITE = BITES[3];
const SWALLOWED = LAST_BITE + 0.3;

/** What is in the mouth at each bite: distance from the feet of the skier. */
const BITTEN = [1.7, 1.15, 0.55, 0.12] as const;

/** Smooth progress from 0 to 1 between two moments. */
function between(seconds: number, from: number, to: number): number {
  const t = Math.min(1, Math.max(0, (seconds - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Half the height of the skier: they turn around their middle. */
export const SKIER_MIDDLE = 0.95;
/** Height of the open mouth. */
const MOUTH = 2.12;

/** Number of bites already taken. */
export const bitesAt = (seconds: number) => BITES.filter((bite) => seconds >= bite).length;

export function heldAt(seconds: number): Held {
  const lift = between(seconds, GRABBED, LIFTED);
  // Moves along between two bites, to bring the next one to the mouth.
  let bitten: number = BITTEN[0];
  for (let i = 1; i < BITES.length; i++) {
    bitten = mix(bitten, BITTEN[i]!, between(seconds, BITES[i - 1]! + 0.1, BITES[i]! - 0.15));
  }
  return {
    height: mix(SKIER_MIDDLE, MOUTH, lift),
    // Swings out on the way up, to pass in front of the belly.
    forward: mix(0.75, 0.62, lift) + Math.sin(lift * Math.PI) * 0.4,
    side: (bitten - SKIER_MIDDLE) * lift,
    turn: lift * 0.5,
  };
}

/** Flight of the hat after the burp, from 0 to 1, or null before. */
export function hatFlight(seconds: number): number | null {
  return seconds < burpSeconds ? null : Math.min(1, (seconds - burpSeconds) / 0.6);
}

/** Steps per second while chasing, for both feet. */
const STEPS_PER_SECOND = 5;

function runPose(seconds: number): YetiPose {
  const phase = seconds * STEPS_PER_SECOND * Math.PI;
  const swing = Math.sin(phase);
  // The foot in the air is the one coming forward.
  const kneeOf = (side: number) => 0.25 + Math.max(0, Math.cos(phase) * side) * 1.1;
  return {
    body: 0.3,
    head: -0.2 + Math.sin(phase * 2) * 0.06,
    jaw: 0.35 + Math.sin(phase) * 0.15,
    belly: 1,
    crouch: 0.05,
    hop: Math.abs(Math.cos(phase)) * 0.16,
    // Arms up, ready to grab.
    armForward: [1.9 - swing * 0.35, 1.9 + swing * 0.35],
    armOut: [0.45, 0.45],
    elbow: [0.5 + swing * 0.2, 0.5 - swing * 0.2],
    legForward: [swing * 0.85, -swing * 0.85],
    knee: [kneeOf(1), kneeOf(-1)],
  };
}

/** Opens before each bite, and snaps shut on it. */
const mouthAt = (seconds: number) =>
  Math.max(
    ...BITES.map(
      (bite) =>
        between(seconds, bite - 0.36, bite - 0.14) * (1 - between(seconds, bite - 0.07, bite)),
    ),
  );

function eatPose(seconds: number): YetiPose {
  const grab = between(seconds, 0, GRABBED);
  const lift = between(seconds, GRABBED, LIFTED);
  const pat = between(seconds, LAST_BITE + 0.1, SWALLOWED + 0.1);
  const open = mouthAt(seconds);
  // Bends over each bite.
  const snap = Math.max(...BITES.map((bite) => 1 - Math.abs(seconds - bite - 0.04) / 0.14), 0);
  const isBurping = seconds >= burpSeconds && seconds < burpSeconds + 0.45;
  const isChewing = seconds > BITES[0] + 0.05 && seconds < burpSeconds - 0.15 && open < 0.05;
  const chew = isChewing ? Math.abs(Math.sin(seconds * 18)) * 0.22 : 0;
  const gulp = Math.max(0, 1 - Math.abs(seconds - SWALLOWED - 0.1) / 0.3);

  // Hands low to grab, then at the height of the mouth.
  const armForward = mix(mix(0.6, 0.85, grab), 1.2, lift);
  const elbow = mix(0.15, 1.4, lift);
  const armOut = mix(-0.2, 0.3, lift);
  const rubbing = Math.sin(seconds * 13);
  return {
    body: mix(0.25, 0.05, lift) + snap * 0.12 - (isBurping ? 0.15 : 0),
    head: -0.4 * open + snap * 0.12 - (isBurping ? 0.35 : 0),
    jaw: open * 1.05 + chew + (isBurping ? 0.9 : 0),
    belly: 1 + gulp * 0.12 + pat * 0.08,
    crouch: mix(0.12 * grab, 0, lift) + gulp * 0.1,
    hop: 0,
    // Both hands hold the skier, then one rubs the belly.
    armForward: [mix(armForward, 0.15, pat), mix(armForward, 0.75 + rubbing * 0.12, pat)],
    armOut: [mix(armOut, 0.45, pat), mix(armOut, -0.05 + rubbing * 0.1, pat)],
    elbow: [mix(elbow, 0.3, pat), mix(elbow, 1.45, pat)],
    legForward: [0, 0],
    knee: [0, 0],
  };
}

/** The pose to reach. The model gets there smoothly. */
export function yetiPose({ state, seconds }: Pick<Yeti, "state" | "seconds">): YetiPose {
  return state === "eating" ? eatPose(Math.min(seconds, eatSeconds)) : runPose(seconds);
}
