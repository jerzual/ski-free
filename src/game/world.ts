import { config } from "./config";
import { noise } from "./noise";
import { type ObjectKind, objectRules, type WorldObject } from "./objects";
import { createRng } from "./rng";

const { chunkSize, minSpacing, landingLength, landingHalfWidth } = config.world;

/** Each cell holds one object at most. Must divide the chunk, and be larger than the spacing. */
const CELL = 4;
const CELLS_PER_CHUNK = chunkSize / CELL;

/** Forests and clearings are about this wide. */
const FOREST_SIZE = 28;

/** Area kept around the skier, in units. A little more than what the camera sees. */
const ACTIVE = { side: 48, uphill: 30, downhill: 26 };

const kinds = Object.keys(objectRules) as ObjectKind[];
const totalWeight = kinds.reduce((sum, kind) => sum + objectRules[kind].weight, 0);

function pickKind(roll: number): ObjectKind {
  let rest = roll * totalWeight;
  return kinds.find((kind) => (rest -= objectRules[kind].weight) < 0) ?? "smallTree";
}

function density(seed: string, x: number, y: number): number {
  const { startDensity, maxDensity, maxDensityDistance } = config.world;
  const difficulty = Math.min(1, Math.max(0, y / maxDensityDistance));
  const forest = noise(seed, x / FOREST_SIZE, y / FOREST_SIZE);
  return (startDensity + (maxDensity - startDensity) * difficulty) * (0.4 + 1.2 * forest);
}

interface Candidate extends WorldObject {
  priority: number;
}

/** What a cell would hold if it were alone. Depends on nothing but the seed and the cell. */
function createCandidate(seed: string, cellX: number, cellY: number): Candidate | null {
  const rng = createRng(seed, "cell", cellX, cellY);
  const x = (cellX + rng.next()) * CELL;
  const y = (cellY + rng.next()) * CELL;
  if (Math.hypot(x, y - 4) < config.world.startClearRadius) return null;
  if (!rng.chance(density(seed, x, y))) return null;

  const kind = pickKind(rng.next());
  return {
    id: `${cellX},${cellY}`,
    kind,
    variant: rng.int(0, objectRules[kind].variants - 1),
    x,
    y,
    // Ramps and gates win over their neighbours, because they are rare.
    priority: rng.next() + (kind === "ramp" || kind === "gate" ? 1 : 0),
  };
}

/**
 * Generates the objects of a chunk. Conflicts are settled by looking at the neighbouring cells,
 * even across chunks, so the result never depends on what was generated before.
 */
export function generateChunk(seed: string, chunkX: number, chunkY: number): WorldObject[] {
  const cache = new Map<string, Candidate | null>();
  const candidateAt = (cellX: number, cellY: number) => {
    const key = `${cellX},${cellY}`;
    let candidate = cache.get(key);
    if (candidate === undefined) {
      candidate = createCandidate(seed, cellX, cellY);
      cache.set(key, candidate);
    }
    return candidate;
  };

  const isFree = (object: Candidate, cellX: number, cellY: number) => {
    const isTree = object.kind === "smallTree" || object.kind === "largeTree";
    const uphillCells = isTree ? Math.ceil(landingLength / CELL) : 1;
    for (let y = cellY - uphillCells; y <= cellY + 1; y++) {
      for (let x = cellX - 1; x <= cellX + 1; x++) {
        const other = candidateAt(x, y);
        if (!other || other === object) continue;
        const isTooClose = Math.hypot(object.x - other.x, object.y - other.y) < minSpacing;
        if (isTooClose && other.priority > object.priority) return false;

        const below = object.y - other.y;
        const isInLanding =
          other.kind === "ramp" &&
          below > 0 &&
          below < landingLength &&
          Math.abs(object.x - other.x) < landingHalfWidth;
        if (isTree && isInLanding) return false;
      }
    }
    return true;
  };

  const objects: WorldObject[] = [];
  for (let row = 0; row < CELLS_PER_CHUNK; row++) {
    for (let column = 0; column < CELLS_PER_CHUNK; column++) {
      const cellX = chunkX * CELLS_PER_CHUNK + column;
      const cellY = chunkY * CELLS_PER_CHUNK + row;
      const candidate = candidateAt(cellX, cellY);
      if (!candidate || !isFree(candidate, cellX, cellY)) continue;
      const { id, kind, variant, x, y } = candidate;
      objects.push({ id, kind, variant, x, y });
    }
  }
  return objects;
}

export interface World {
  /** Objects around the skier. The array is replaced when chunks come and go. */
  objects: readonly WorldObject[];
  /** Loads the chunks around a position, and drops the others. */
  update(x: number, y: number): void;
}

export function createWorld(seed: string): World {
  let chunks = new Map<string, WorldObject[]>();
  let area = "";

  const world: World = {
    objects: [],
    update(x, y) {
      const left = Math.floor((x - ACTIVE.side) / chunkSize);
      const right = Math.floor((x + ACTIVE.side) / chunkSize);
      const top = Math.floor((y - ACTIVE.uphill) / chunkSize);
      const bottom = Math.floor((y + ACTIVE.downhill) / chunkSize);
      const newArea = [left, right, top, bottom].join();
      if (newArea === area) return;
      area = newArea;

      const kept = new Map<string, WorldObject[]>();
      for (let chunkY = top; chunkY <= bottom; chunkY++) {
        for (let chunkX = left; chunkX <= right; chunkX++) {
          const key = `${chunkX},${chunkY}`;
          kept.set(key, chunks.get(key) ?? generateChunk(seed, chunkX, chunkY));
        }
      }
      chunks = kept;
      world.objects = [...kept.values()].flat();
    },
  };
  return world;
}
