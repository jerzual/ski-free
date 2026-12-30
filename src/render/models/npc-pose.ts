import type { SkierPose } from "./skier-pose";
import { glide, sit } from "./skier-pose";

/** Skis in a V, legs apart, and arms looking for balance. */
export function beginnerPose(seconds: number, isTumbling: boolean): SkierPose {
  const wobble = Math.sin(seconds * 7);
  if (isTumbling) return { ...sit, armOut: 1.6 + wobble * 0.3, elbow: 0.5 };
  return {
    ...glide,
    body: 0.15 + Math.sin(seconds * 5) * 0.12,
    head: -0.2,
    twist: wobble * 0.25,
    look: -wobble * 0.25,
    armForward: 0.3,
    armOut: 1.3 + Math.sin(seconds * 9) * 0.35,
    elbow: 0.5,
    legOut: 0.32,
    plough: 0.32,
    crouch: 0.1,
  };
}

/**
 * Sideways on the board, looking ahead. `side` goes from -1 to 1, and is the side of the rider that
 * goes first. `turn` is how sharp the current turn is, from 0 to 1.
 */
export function snowboarderPose(side: number, turn: number, isTumbling: boolean): SkierPose {
  return {
    ...glide,
    body: isTumbling ? 0.8 : 0.25 + turn * 0.2,
    head: isTumbling ? -0.2 : -0.1,
    twist: -side * 0.7,
    look: -side * 0.6,
    armForward: 0.15,
    armOut: isTumbling ? 0.8 : 1.25 + turn * 0.35,
    elbow: 0.5,
    legOut: 0.5,
    skiLift: isTumbling ? 1 : 0,
    crouch: isTumbling ? 0.25 : 0.1 + turn * 0.1,
  };
}

export interface DogPose {
  /** Nose up: the dog sits on its back legs. */
  sit: number;
  head: number;
  jaw: number;
  tail: number;
  /** Swing of the legs, from -1 to 1: opposite corners move together. */
  step: number;
}

const BARKS_PER_SECOND = 2.5;

export function dogPose(seconds: number, isBarking: boolean): DogPose {
  const tail = Math.sin(seconds * 14) * 0.5;
  if (!isBarking) return { sit: 0, head: 0.1, jaw: 0.15, tail, step: Math.sin(seconds * 9) };
  const bark = Math.max(0, Math.sin(seconds * BARKS_PER_SECOND * Math.PI * 2));
  return { sit: 1, head: 0.1 - bark * 0.35, jaw: bark * 0.7, tail, step: 0 };
}
