import { collide } from "./collisions";
import { config } from "./config";
import { createSkier, type Skier, type SkierInput, stepSkier } from "./skier";
import { createWorld, type World } from "./world";

export interface Run {
  readonly skier: Skier;
  readonly world: World;
  /** Advances by one fixed step. The same seed and inputs always give the same run. */
  step(input: SkierInput): void;
}

export function createRun(seed: string): Run {
  const skier = createSkier();
  const world = createWorld(seed);
  world.update(skier.x, skier.y);

  return {
    skier,
    world,
    step(input) {
      stepSkier(skier, input, config.simulation.stepSeconds);
      world.update(skier.x, skier.y);
      collide(skier, world.objects);
    },
  };
}
