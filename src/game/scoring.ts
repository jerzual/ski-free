import { SKIER_HALF_WIDTH } from "./collisions";
import { config } from "./config";
import { objectRules, type WorldObject } from "./objects";
import type { Skier } from "./skier";

export type ScoreEvent = keyof typeof config.scoring.events;

/** What scored, and where on the slope. */
export interface ScorePlace {
  event: ScoreEvent;
  x: number;
  y: number;
}

export interface Scoring {
  score: number;
  /** Applied to the last event. Back to 1 when the combo ends. */
  multiplier: number;
  comboSeconds: number;
  /** Seconds without scoring, minus what scoring events took off. Drives the yeti. */
  hungerSeconds: number;
  /** Objects that have already scored. */
  scored: Set<string>;
}

export const createScoring = (): Scoring => ({
  score: 0,
  multiplier: 1,
  comboSeconds: 0,
  hungerSeconds: 0,
  scored: new Set(),
});

/** Adds the points of an event, and returns them. */
export function addScore(scoring: Scoring, event: ScoreEvent): number {
  const { comboWindowSeconds, maxMultiplier, events } = config.scoring;
  scoring.multiplier =
    scoring.comboSeconds > 0 ? Math.min(maxMultiplier, scoring.multiplier + 1) : 1;
  scoring.comboSeconds = comboWindowSeconds;

  const { points, reliefSeconds } = events[event];
  scoring.hungerSeconds = Math.max(0, scoring.hungerSeconds - reliefSeconds);
  scoring.score += points * scoring.multiplier;
  return points * scoring.multiplier;
}

export function breakCombo(scoring: Scoring): void {
  scoring.comboSeconds = 0;
  scoring.multiplier = 1;
}

export function stepCombo(scoring: Scoring, dt: number): void {
  scoring.comboSeconds -= dt;
  if (scoring.comboSeconds <= 0) breakCombo(scoring);
}

/** What the skier scores for the objects passed since `previousY`. Each one counts once. */
export function findPassed(
  scoring: Scoring,
  skier: Skier,
  previousY: number,
  objects: readonly WorldObject[],
): ScorePlace[] {
  const { nearMissDistance, nearMissMinSpeed } = config.scoring;
  const events: ScorePlace[] = [];

  for (const object of objects) {
    if (object.y <= previousY || object.y > skier.y || scoring.scored.has(object.id)) continue;
    const { effect, halfWidth, height } = objectRules[object.kind];
    const distance = Math.abs(object.x - skier.x);

    if (effect === "gate" && distance < halfWidth) {
      events.push({ event: "gate", x: object.x, y: object.y });
    } else if (effect === "solid" && distance < halfWidth + SKIER_HALF_WIDTH && skier.z >= height) {
      events.push({ event: "hop", x: object.x, y: object.y });
    } else if (
      effect === "solid" &&
      distance < halfWidth + SKIER_HALF_WIDTH + nearMissDistance &&
      skier.speed >= nearMissMinSpeed &&
      skier.z < height &&
      skier.invulnerableSeconds === 0
    ) {
      events.push({ event: "nearMiss", x: object.x, y: object.y });
    } else {
      continue;
    }
    scoring.scored.add(object.id);
  }
  return events;
}
