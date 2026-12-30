import { hitObstacle, SKIER_HALF_DEPTH, SKIER_HALF_WIDTH } from "./collisions";
import { config } from "./config";
import { objectRules, type WorldObject } from "./objects";
import type { Rng } from "./rng";
import type { Skier } from "./skier";

export type NpcKind = "beginner" | "snowboarder";

/** Someone else on the slope. */
export interface Npc {
  id: number;
  kind: NpcKind;
  /** After hitting something, beginners sit in the snow and snowboarders flip over it. */
  state: "riding" | "tumbling";
  x: number;
  y: number;
  /** Position one step earlier, to draw smooth movements. */
  previousX: number;
  previousY: number;
  /** Radians, like the skier's: 0 is straight downhill, positive is right. */
  heading: number;
  targetHeading: number;
  /** Time left before picking another direction. */
  turnSeconds: number;
  tumbleSeconds: number;
}

const kinds: readonly NpcKind[] = ["beginner", "snowboarder"];
const HALF_WIDTH = 0.45;
const HALF_DEPTH = 0.2;
/** A skier above this height passes over them. */
const HEIGHT = 1.2;

/** Distance before the first obstacle in a direction. */
function clearDistance({ x, y }: Npc, heading: number, objects: readonly WorldObject[]): number {
  let clear = Infinity;
  for (const object of objects) {
    const { effect, halfWidth } = objectRules[object.kind];
    if (effect !== "solid") continue;
    const dx = object.x - x;
    const dy = object.y - y;
    const along = dx * Math.sin(heading) + dy * Math.cos(heading);
    const across = Math.abs(dx * Math.cos(heading) - dy * Math.sin(heading));
    if (along > 0 && across < halfWidth + HALF_WIDTH) clear = Math.min(clear, along);
  }
  return clear;
}

/** Picks a random direction. Better riders look at several, and take the clearest one. */
function pickDirection(npc: Npc, objects: readonly WorldObject[], rng: Rng): void {
  const { maxTurnDegrees, turnSeconds, foresight } = config.npcs[npc.kind];
  const limit = (maxTurnDegrees * Math.PI) / 180;
  npc.turnSeconds = rng.range(turnSeconds[0], turnSeconds[1]);
  let best = -1;
  for (let i = 0; i < foresight; i++) {
    const heading = rng.range(-limit, limit);
    const clear = clearDistance(npc, heading, objects);
    if (clear <= best) continue;
    best = clear;
    npc.targetHeading = heading;
  }
}

function move(npc: Npc, objects: readonly WorldObject[], rng: Rng, dt: number): void {
  const { speed, turnRate, tumbleSeconds } = config.npcs[npc.kind];
  npc.previousX = npc.x;
  npc.previousY = npc.y;

  if (npc.state === "tumbling") {
    npc.tumbleSeconds -= dt;
    // Back to riding once clear of whatever was hit, to not tumble twice on it.
    if (npc.tumbleSeconds <= 0 && !touchesObstacle(npc, objects)) npc.state = "riding";
    else if (npc.tumbleSeconds > 0 && npc.kind === "beginner") return;
  }

  npc.turnSeconds -= dt;
  if (npc.turnSeconds <= 0) pickDirection(npc, objects, rng);
  npc.heading += (npc.targetHeading - npc.heading) * (1 - Math.exp(-turnRate * dt));
  npc.x += Math.sin(npc.heading) * speed * dt;
  npc.y += Math.cos(npc.heading) * speed * dt;

  if (npc.state === "riding" && touchesObstacle(npc, objects)) {
    npc.state = "tumbling";
    npc.tumbleSeconds = tumbleSeconds;
  }
}

function touchesObstacle({ x, y }: Npc, objects: readonly WorldObject[]): boolean {
  return objects.some((object) => {
    const { effect, halfWidth, halfDepth } = objectRules[object.kind];
    return (
      effect === "solid" &&
      Math.abs(object.x - x) < halfWidth + HALF_WIDTH / 2 &&
      Math.abs(object.y - y) < halfDepth + HALF_DEPTH
    );
  });
}

/** The other people on the slope, near the skier. Their own random stream keeps runs repeatable. */
export function createNpcs(rng: Rng) {
  const npcs: Npc[] = [];
  let nextId = 0;

  function spawn(kind: NpcKind, skier: Skier): void {
    const { spawnOffset, spawnHalfWidth } = config.npcs[kind];
    const x = skier.x + rng.range(-spawnHalfWidth, spawnHalfWidth);
    const y = skier.y + spawnOffset;
    npcs.push({
      id: nextId++,
      kind,
      state: "riding",
      x,
      y,
      previousX: x,
      previousY: y,
      heading: 0,
      targetHeading: 0,
      turnSeconds: 0,
      tumbleSeconds: 0,
    });
  }

  return {
    list: npcs as readonly Npc[],
    step(skier: Skier, objects: readonly WorldObject[], dt: number): void {
      const { startDistance, despawnDistance, despawnHalfWidth } = config.npcs;

      for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i]!;
        move(npc, objects, rng, dt);
        const isFar =
          Math.abs(npc.y - skier.y) > despawnDistance ||
          Math.abs(npc.x - skier.x) > despawnHalfWidth;
        if (isFar) npcs.splice(i, 1);
      }

      if (skier.y < startDistance) return;
      for (const kind of kinds) {
        const { limit, averageSeconds } = config.npcs[kind];
        const count = npcs.filter((npc) => npc.kind === kind).length;
        if (count < limit && rng.chance(dt / averageSeconds)) spawn(kind, skier);
      }
    },
    /** Crashes the skier into whoever they touch, who tumbles too. */
    collide(skier: Skier): void {
      if (skier.state === "crashed" || skier.state === "eaten" || skier.z >= HEIGHT) return;
      for (const npc of npcs) {
        const isTouching =
          npc.state === "riding" &&
          Math.abs(npc.x - skier.x) < HALF_WIDTH + SKIER_HALF_WIDTH &&
          Math.abs(npc.y - skier.y) < HALF_DEPTH + SKIER_HALF_DEPTH;
        if (!isTouching || !hitObstacle(skier)) continue;
        npc.state = "tumbling";
        npc.tumbleSeconds = config.npcs[npc.kind].tumbleSeconds;
        return;
      }
    },
  };
}
