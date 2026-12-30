import { config } from "../game/config";
import type { Skier } from "../game/skier";
import type { Phase } from "../game/store";
import type { Yeti } from "../game/yeti";
import { type Arrangement, type Layer, LAYERS } from "./track";

export interface Situation {
  phase: Phase;
  skier: Pick<Skier, "state" | "launchedBy" | "crashSeconds">;
  yeti: Pick<Yeti, "state">;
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
  /** From 0 to 1. */
  level: number;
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
  drone: 0,
};

/** The filter closes on impact, then opens faster and faster until the skier is up again. */
function crashLowpass(secondsLeft: number): number {
  const progress = 1 - Math.min(1, secondsLeft / config.skier.crashSeconds);
  return 350 * (OPEN / 350) ** (progress ** 2);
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
    drone: hasMetYeti && !isChased ? drone : 0,
  };
}

/** Decides how the music follows the game. */
export function direct(situation: Situation): Mix {
  const { phase, isOptionsOpen } = situation;
  if (phase === "gameover") return { ...FULL, layers: ["pad"], level: 0.8 };

  const mix: Mix = phase === "menu" ? { ...FULL, layers: ["drums", "pad"] } : directRun(situation);
  // The levels can only be judged on the real music.
  if (isOptionsOpen) return { ...mix, lowpass: FULL.lowpass, highpass: FULL.highpass };
  if (phase === "menu") return { ...mix, lowpass: 900, level: 0.7 };
  if (phase === "paused") return { ...mix, lowpass: Math.min(mix.lowpass, 500), level: 0.5 };
  return mix;
}
