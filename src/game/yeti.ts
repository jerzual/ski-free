import { config } from "./config";
import type { Rng } from "./rng";
import type { Scoring } from "./scoring";
import type { Skier } from "./skier";

export interface Yeti {
  state: "away" | "chasing" | "leaving" | "eating";
  x: number;
  y: number;
  /** Time spent in the current state. */
  seconds: number;
  /** Number of chases started during the run. */
  chases: number;
  /** Time since the start of the run. */
  age: number;
}

export type YetiEvent = "yetiComes" | "yetiLeaves" | "eaten";

export const createYeti = (): Yeti => ({
  state: "away",
  x: 0,
  y: 0,
  seconds: 0,
  chases: 0,
  age: 0,
});

/** Chance per second that the yeti attacks. */
export function attackRisk(hungerSeconds: number): number {
  const { graceSeconds, rampSeconds, maxRiskPerSecond } = config.yeti;
  const progress = Math.min(1, Math.max(0, (hungerSeconds - graceSeconds) / rampSeconds));
  return maxRiskPerSecond * progress ** 2;
}

/** From 0 (calm) to 1 (the attack risk is at its highest). */
export function hungerLevel(hungerSeconds: number): number {
  const { graceSeconds, rampSeconds } = config.yeti;
  return Math.min(1, hungerSeconds / (graceSeconds + rampSeconds));
}

function enter(yeti: Yeti, state: Yeti["state"]): void {
  yeti.state = state;
  yeti.seconds = 0;
}

/**
 * Hunger only grows while the yeti is away, and faster as the run goes on. It stops at the highest
 * risk, so that scoring always helps.
 */
export function stepYeti(
  yeti: Yeti,
  skier: Skier,
  scoring: Scoring,
  rng: Rng,
  dt: number,
): YetiEvent | null {
  const { spawnDistance, catchDistance, chaseSeconds, speedRatio, speedGrowthPerChase } =
    config.yeti;
  const { graceSeconds, rampSeconds, impatienceSeconds } = config.yeti;
  yeti.seconds += dt;
  yeti.age += dt;

  if (yeti.state === "away") {
    scoring.hungerSeconds = Math.min(
      graceSeconds + rampSeconds,
      scoring.hungerSeconds + dt * (1 + yeti.age / impatienceSeconds),
    );
    if (!rng.chance(1 - Math.exp(-attackRisk(scoring.hungerSeconds) * dt))) return null;
    enter(yeti, "chasing");
    yeti.chases++;
    yeti.x = skier.x + rng.range(-8, 8);
    yeti.y = skier.y - spawnDistance;
    return "yetiComes";
  }

  const dx = skier.x - yeti.x;
  const dy = skier.y - yeti.y;
  const distance = Math.hypot(dx, dy);

  if (yeti.state === "chasing") {
    // The skier can't be caught in mid-air.
    if (distance < catchDistance && skier.z < 1) {
      enter(yeti, "eating");
      yeti.x = skier.x;
      yeti.y = skier.y;
      skier.state = "eaten";
      skier.speed = 0;
      skier.z = 0;
      return "eaten";
    }
    if (yeti.seconds > chaseSeconds) {
      enter(yeti, "leaving");
      scoring.hungerSeconds /= 2;
      return "yetiLeaves";
    }
    const speed =
      config.skier.maxSpeed * speedRatio * (1 + speedGrowthPerChase) ** (yeti.chases - 1);
    const step = Math.min(1, (speed * dt) / Math.max(distance, 0.001));
    yeti.x += dx * step;
    yeti.y += dy * step;
  } else if (yeti.state === "leaving") {
    // It stands there, sulking, until the skier is far enough. It never waits forever.
    if (distance > spawnDistance * 1.5 || yeti.seconds > 6) enter(yeti, "away");
  }
  return null;
}
