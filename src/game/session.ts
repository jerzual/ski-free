import { config } from "./config";
import { createFixedLoop } from "./fixed-loop";
import { createSteering } from "./input/steering";
import { createRun } from "./run";
import { useGameStore } from "./store";

/**
 * The current run, with its inputs. It changes every frame, so it is a plain mutable object read
 * by the renderer, and stays out of the zustand stores.
 */
export function createSession(seed: string) {
  const steering = createSteering();
  const { skier, world, step } = createRun(seed);
  const previous = { x: skier.x, y: skier.y, z: skier.z };
  /** Smoothed position of the skier, for display only. */
  const view = { ...previous };

  const { stepSeconds, maxFrameSeconds } = config.simulation;
  const advance = createFixedLoop(
    () => {
      previous.x = skier.x;
      previous.y = skier.y;
      previous.z = skier.z;
      step(steering);
      steering.jump = false;
    },
    stepSeconds,
    maxFrameSeconds,
  );

  return {
    steering,
    skier,
    world,
    view,
    update(frameSeconds: number) {
      const progress = advance(frameSeconds);
      view.x = previous.x + (skier.x - previous.x) * progress;
      view.y = previous.y + (skier.y - previous.y) * progress;
      view.z = previous.z + (skier.z - previous.z) * progress;
    },
  };
}

export const session = createSession(useGameStore.getState().seed);
