import { config } from "../game/config";
import type { Skier } from "../game/skier";

const degrees = (value: number) => (value * Math.PI) / 180;

const names = [
  "ski-down",
  "ski-down-right-2",
  "ski-down-right-1",
  "ski-right",
  "jump",
  "jump-side",
  "flip-upside-down",
  "flip-headstand",
  "crash-ouch",
  "sit",
] as const;

export type SkierFrame = `characters/skier/${(typeof names)[number]}`;

export const skierFrames = names.map((name): SkierFrame => `characters/skier/${name}`);

/** After a crash, the skier sits up for this long before leaving. */
const SIT_SECONDS = 0.5;

/** The sprites only face right: negative headings use them mirrored. */
export function skierFrame({
  state,
  heading,
  crashSeconds,
  trickSeconds,
}: Pick<Skier, "state" | "heading" | "crashSeconds" | "trickSeconds">): SkierFrame {
  const angle = Math.abs(heading);
  if (state === "crashed") {
    return crashSeconds > SIT_SECONDS ? "characters/skier/crash-ouch" : "characters/skier/sit";
  }
  if (state === "airborne") {
    if (trickSeconds > config.skier.trickSeconds / 2) return "characters/skier/flip-upside-down";
    if (trickSeconds > 0) return "characters/skier/flip-headstand";
    return angle < degrees(30) ? "characters/skier/jump" : "characters/skier/jump-side";
  }
  if (angle < degrees(15)) return "characters/skier/ski-down";
  if (angle < degrees(45)) return "characters/skier/ski-down-right-2";
  if (angle < degrees(75)) return "characters/skier/ski-down-right-1";
  return "characters/skier/ski-right";
}
