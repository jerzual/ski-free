import { hitObstacle, SKIER_HALF_DEPTH, SKIER_HALF_WIDTH } from "./collisions";
import { config } from "./config";
import { objectRules, type WorldObject } from "./objects";
import type { Rng } from "./rng";
import type { Skier } from "./skier";

export type NpcKind = "beginner" | "snowboarder" | "dog";

/** Someone else on the slope, or a dog. */
export interface Npc {
  id: number;
  kind: NpcKind;
  /** After hitting something, beginners sit in the snow and snowboarders flip over it. The dog just barks. */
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
  /** From 0 to 1: decides on the colour of their clothes. */
  look: number;
}

const kinds: readonly NpcKind[] = ["beginner", "snowboarder", "dog"];
const HALF_WIDTH = 0.45;
const HALF_DEPTH = 0.2;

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
  const { minTurnDegrees, maxTurnDegrees, turnSeconds, foresight } = config.npcs[npc.kind];
  npc.turnSeconds = rng.range(turnSeconds[0], turnSeconds[1]);
  let best = -1;
  for (let i = 0; i < foresight; i++) {
    const turn = rng.range(-1, 1);
    const degrees = minTurnDegrees + (maxTurnDegrees - minTurnDegrees) * Math.abs(turn);
    const heading = (Math.sign(turn) * degrees * Math.PI) / 180;
    const clear = clearDistance(npc, heading, objects);
    if (clear <= best) continue;
    best = clear;
    npc.targetHeading = heading;
  }
}

/** The dog stops to bark at the skier, and at whoever ran into it. */
export function isBarking(npc: Npc, skier: Pick<Skier, "x" | "y">): boolean {
  if (npc.kind !== "dog") return false;
  const distance = Math.hypot(npc.x - skier.x, npc.y - skier.y);
  return npc.state === "tumbling" || distance < config.npcs.barkDistance;
}

function move(npc: Npc, skier: Skier, objects: readonly WorldObject[], rng: Rng, dt: number): void {
  const { speed, turnRate, tumbleSeconds } = config.npcs[npc.kind];
  npc.previousX = npc.x;
  npc.previousY = npc.y;

  if (npc.state === "tumbling") {
    npc.tumbleSeconds -= dt;
    // Back to riding once clear of whatever was hit, to not tumble twice on it.
    if (npc.tumbleSeconds <= 0 && !touchesObstacle(npc, objects)) npc.state = "riding";
    else if (npc.tumbleSeconds > 0 && npc.kind !== "snowboarder") return;
  }

  if (isBarking(npc, skier)) return;

  npc.turnSeconds -= dt;
  if (npc.turnSeconds <= 0) pickDirection(npc, objects, rng);
  npc.heading += (npc.targetHeading - npc.heading) * (1 - Math.exp(-turnRate * dt));
  npc.x += Math.sin(npc.heading) * speed * dt;
  npc.y += Math.cos(npc.heading) * speed * dt;

  // The dog is clever enough to walk around things.
  if (npc.kind !== "dog" && npc.state === "riding" && touchesObstacle(npc, objects)) {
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
  const spawned: Record<NpcKind, number> = { beginner: 0, snowboarder: 0, dog: 0 };

  function spawn(kind: NpcKind, skier: Skier): void {
    const { spawnOffset, spawnHalfWidth } = config.npcs[kind];
    const x = skier.x + rng.range(-spawnHalfWidth, spawnHalfWidth);
    const y = skier.y + spawnOffset;
    spawned[kind]++;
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
      look: rng.next(),
    });
  }

  return {
    list: npcs as readonly Npc[],
    step(skier: Skier, objects: readonly WorldObject[], dt: number): void {
      const { despawnDistance, despawnHalfWidth } = config.npcs;

      for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i]!;
        move(npc, skier, objects, rng, dt);
        const isFar =
          Math.abs(npc.y - skier.y) > despawnDistance ||
          Math.abs(npc.x - skier.x) > despawnHalfWidth;
        if (isFar) npcs.splice(i, 1);
      }

      for (const kind of kinds) {
        const { startDistance, limit, runLimit, averageSeconds } = config.npcs[kind];
        if (skier.y < startDistance || spawned[kind] >= runLimit) continue;
        const count = npcs.filter((npc) => npc.kind === kind).length;
        if (count < limit && rng.chance(dt / averageSeconds)) spawn(kind, skier);
      }
    },
    /** Crashes the skier into whoever they touch, who tumbles too. */
    collide(skier: Skier): void {
      if (skier.state === "crashed" || skier.state === "eaten") return;
      for (const npc of npcs) {
        const isTouching =
          npc.state === "riding" &&
          skier.z < config.npcs[npc.kind].height &&
          Math.abs(npc.x - skier.x) < HALF_WIDTH + SKIER_HALF_WIDTH &&
          Math.abs(npc.y - skier.y) < HALF_DEPTH + SKIER_HALF_DEPTH;
        if (!isTouching || !hitObstacle(skier, npc)) continue;
        npc.state = "tumbling";
        npc.tumbleSeconds = config.npcs[npc.kind].tumbleSeconds;
        return;
      }
    },
  };
}
