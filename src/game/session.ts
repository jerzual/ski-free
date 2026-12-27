import { config } from "./config";
import { createFixedLoop } from "./fixed-loop";
import { createSteering } from "./input/steering";
import { createSkier, stepSkier } from "./skier";

/**
 * The current run. It changes every frame, so it is a plain mutable object read by the renderer,
 * and stays out of the zustand stores.
 */
export function createSession() {
  const steering = createSteering();
  const skier = createSkier();
  const previous = { x: skier.x, y: skier.y };
  /** Smoothed position of the skier, for display only. */
  const view = { x: skier.x, y: skier.y };

  const { stepSeconds, maxFrameSeconds } = config.simulation;
  const advance = createFixedLoop(
    () => {
      previous.x = skier.x;
      previous.y = skier.y;
      stepSkier(skier, steering.heading, stepSeconds);
    },
    stepSeconds,
    maxFrameSeconds,
  );

  return {
    steering,
    skier,
    view,
    update(frameSeconds: number) {
      const progress = advance(frameSeconds);
      view.x = previous.x + (skier.x - previous.x) * progress;
      view.y = previous.y + (skier.y - previous.y) * progress;
    },
  };
}

export const session = createSession();
