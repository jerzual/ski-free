import { config } from "../game/config";
import { isBarking } from "../game/npcs";
import type { Run, RunEvent } from "../game/run";
import type { LaunchCause, Skier } from "../game/skier";
import { degreeToMidi, foldInto, type Scale } from "./theory";

/** A sound effect to play now. `pan` goes from -1, on the left, to 1. */
export type Cue =
  | { type: "launch" | "land"; cause: LaunchCause }
  | { type: "trick" | "crash" | "groan" | "burp" | "focus" | "press" }
  /** Notes to play one after the other, as MIDI notes. */
  | { type: "score"; notes: number[]; pan: number }
  | { type: "roar"; isFar: boolean; pan: number }
  /** From 0, the head, to 3, the skis. */
  | { type: "bite"; index: number }
  | { type: "bark"; pan: number };

/** Sideways distance at which a sound comes from one side only, in units. */
const PAN_DISTANCE = 14;
const panTo = (x: number, skier: Pick<Skier, "x">) =>
  Math.min(0.8, Math.max(-0.8, (x - skier.x) / PAN_DISTANCE));

/** Minor pentatonic: never clashes with the chords of the song. */
const PENTATONIC = [0, 2, 3, 4, 6];
const SCORE_LOW = 72;

/** The note of a multiplier, in the key of the song: each step is higher. */
export function scoreNote(root: number, scale: Scale, multiplier: number): number {
  const step = multiplier - 1;
  const octave = 7 * Math.floor(step / PENTATONIC.length);
  const base = foldInto(root, SCORE_LOW);
  return degreeToMidi(base, scale, PENTATONIC[step % PENTATONIC.length]! + octave);
}

export interface EventContext {
  run: Pick<Run, "skier" | "yeti" | "scoring">;
  song: { root: number; scale: Scale };
  hasMetYeti: boolean;
}

/** The sound of something that happened in the run, if it has one. */
export function cueOf(event: RunEvent, { run, song, hasMetYeti }: EventContext): Cue | null {
  switch (event.type) {
    case "score": {
      const { multiplier } = run.scoring;
      const { event: reason, x } = event.place;
      // The more it's worth, the longer the tune.
      const length = reason === "trick" ? 3 : reason === "jump" ? 2 : 1;
      const notes = Array.from({ length }, (_, i) =>
        scoreNote(song.root, song.scale, multiplier + i * 2),
      );
      return { type: "score", notes, pan: panTo(x, run.skier) };
    }
    // The yeti is a surprise: a new player must not hear it coming, or wonder what has left.
    case "yetiComes":
      return hasMetYeti ? { type: "roar", isFar: true, pan: panTo(run.yeti.x, run.skier) } : null;
    case "yetiLeaves":
      return hasMetYeti ? { type: "groan" } : null;
    case "eaten":
      return { type: "roar", isFar: false, pan: 0 };
    case "crash":
    case "burp":
      return { type: event.type };
  }
}

/** The dog barks again after this long, if it's still upset. */
const BARK_SECONDS = 1.6;

/** Finds the sounds of what has no event, by comparing the run with the previous frame. */
export function createRunWatcher() {
  let state: Skier["state"] = "skiing";
  let hadTrick = false;
  let mealSeconds = 0;
  let barkSeconds = 0;

  return ({ skier, yeti, npcs }: Pick<Run, "skier" | "yeti" | "npcs">, dt: number): Cue[] => {
    const cues: Cue[] = [];
    const isFlying = skier.state === "airborne";
    if (isFlying && state !== "airborne") cues.push({ type: "launch", cause: skier.launchedBy });
    if (skier.state === "skiing" && state === "airborne") {
      cues.push({ type: "land", cause: skier.launchedBy });
    }
    if (isFlying && skier.hasTrick && !hadTrick) cues.push({ type: "trick" });
    state = skier.state;
    hadTrick = isFlying && skier.hasTrick;

    const seconds = yeti.state === "eating" ? yeti.seconds : 0;
    config.yeti.biteSeconds.forEach((bite, index) => {
      if (mealSeconds < bite && seconds >= bite) cues.push({ type: "bite", index });
    });
    mealSeconds = seconds;

    const dog = npcs.find((npc) => isBarking(npc, skier));
    barkSeconds = dog ? barkSeconds - dt : 0;
    if (dog && barkSeconds <= 0 && skier.state !== "eaten") {
      barkSeconds = BARK_SECONDS;
      cues.push({ type: "bark", pan: panTo(dog.x, skier) });
    }
    return cues;
  };
}

/** Sound of the skis on the snow. Both go from 0 to 1. */
export interface SkiingSound {
  /** Low rumble of the glide. */
  glide: number;
  /** Hiss of the edges, when turning or braking. */
  edge: number;
}

export const SILENT_SKIS: SkiingSound = { glide: 0, edge: 0 };
/** Turning this fast, in radians per second, is as loud as it gets. */
const HARD_TURN = 5;

export function skiingSound(
  { state, speed, heading }: Pick<Skier, "state" | "speed" | "heading">,
  turnSpeed: number,
): SkiingSound {
  if (state === "airborne" || state === "eaten") return SILENT_SKIS;
  const pace = Math.min(1, speed / config.skier.maxSpeed);
  // On their back, the skier slides without any edge.
  if (state === "crashed") return { glide: pace, edge: 0 };
  const turn = Math.min(1, Math.abs(turnSpeed) / HARD_TURN);
  const slip = Math.min(1, turn + Math.abs(Math.sin(heading)) * 0.5);
  return { glide: pace ** 1.5, edge: pace * slip };
}
