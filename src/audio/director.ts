import { config } from "../game/config";
import type { Skier } from "../game/skier";
import type { Phase } from "../game/store";
import type { Yeti } from "../game/yeti";
import { type Arrangement, type Layer, LAYERS } from "./track";

export interface Situation {
  phase: Phase;
  skier: Pick<Skier, "state" | "launchedBy" | "crashSeconds" | "x" | "y">;
  yeti: Pick<Yeti, "state" | "x" | "y">;
  multiplier: number;
  /** From 0 to 1. */
  hunger: number;
  hasMetYeti: boolean;
  isOptionsOpen: boolean;
}

export interface Mix {
  arrangement: Arrangement;
  layers: readonly Layer[];
  /** Frequencies above are removed. */
  lowpass: number;
  /** Frequencies below are removed. */
  highpass: number;
  /** 1 during a run. */
  level: number;
  /** Level of the riff of the chase, which follows the distance of the yeti, from 0 to 1. */
  chaseLevel: number;
  /** Level of the dark drone, from 0 to 1. */
  drone: number;
}

const OPEN = 20000;
const COMBO_MULTIPLIER = 3;
/** Below this hunger, the drone is silent. */
const DRONE_START = 0.4;

const FULL: Mix = {
  arrangement: "normal",
  layers: LAYERS,
  lowpass: OPEN,
  highpass: 20,
  level: 1,
  chaseLevel: 1,
  drone: 0,
};

/** The filter closes on impact, then opens faster and faster until the skier is up again. */
function crashLowpass(secondsLeft: number): number {
  const progress = 1 - Math.min(1, secondsLeft / config.skier.crashSeconds);
  return 350 * (OPEN / 350) ** (progress ** 2);
}

/** Each step of the yeti is heard equally: the level grows by as many decibels. */
function chaseLevel(distance: number): number {
  const { farLevel, closeDistance } = config.audio.chase;
  const { spawnDistance } = config.yeti;
  const progress = (spawnDistance - distance) / (spawnDistance - closeDistance);
  return farLevel ** (1 - Math.min(1, Math.max(0, progress)));
}

function directRun({ skier, yeti, multiplier, hunger, hasMetYeti }: Situation): Mix {
  // The yeti is a surprise: a new player must not hear it coming.
  const isChased = hasMetYeti && yeti.state === "chasing";
  const isFlying = skier.state === "airborne" && skier.launchedBy === "ramp";
  const drone = Math.max(0, (hunger - DRONE_START) / (1 - DRONE_START));
  return {
    ...FULL,
    arrangement: isChased ? "chase" : multiplier >= COMBO_MULTIPLIER ? "combo" : "normal",
    lowpass: skier.state === "crashed" ? crashLowpass(skier.crashSeconds) : FULL.lowpass,
    highpass: isFlying ? 700 : FULL.highpass,
    chaseLevel: isChased ? chaseLevel(Math.hypot(skier.x - yeti.x, skier.y - yeti.y)) : 1,
    drone: hasMetYeti && !isChased ? drone : 0,
  };
}

/** Decides how the music follows the game. */
export function direct(situation: Situation): Mix {
  const { phase, isOptionsOpen } = situation;
  if (phase === "gameover") return { ...FULL, layers: ["pad"], level: 1.4 };

  const mix: Mix = phase === "menu" ? { ...FULL, layers: ["drums", "pad"] } : directRun(situation);
  // The levels can only be judged on the real music.
  if (isOptionsOpen) {
    const { lowpass, highpass, chaseLevel } = FULL;
    return { ...mix, lowpass, highpass, chaseLevel };
  }
  if (phase === "menu") return { ...mix, lowpass: 900, level: 0.7 };
  if (phase === "paused") return { ...mix, lowpass: Math.min(mix.lowpass, 500), level: 0.5 };
  return mix;
}
