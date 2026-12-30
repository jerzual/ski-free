import { config } from "./config";
import { createFixedLoop } from "./fixed-loop";
import { createSteering } from "./input/steering";
import { createRun, type RunEvent } from "./run";
import { type RunStats, useGameStore } from "./store";
import { hungerLevel } from "./yeti";

const position = ({ x, y, z = 0 }: { x: number; y: number; z?: number }) => ({ x, y, z });
type Position = ReturnType<typeof position>;

function interpolate(target: Position, from: Position, to: Position, progress: number) {
  target.x = from.x + (to.x - from.x) * progress;
  target.y = from.y + (to.y - from.y) * progress;
  target.z = from.z + (to.z - from.z) * progress;
}

/**
 * The current run, with its inputs. It changes every frame, so it is a plain mutable object read
 * by the renderer, and stays out of the zustand stores.
 */
export function createSession(seed: string) {
  const steering = createSteering();
  const { stepSeconds, maxFrameSeconds } = config.simulation;

  let run = createRun(seed);
  let events: RunEvent[] = [];
  let previous = { skier: position(run.skier), yeti: position(run.yeti) };
  /** Smoothed positions, for display only. */
  const view = { skier: position(run.skier), yeti: position(run.yeti) };

  const advance = createFixedLoop(
    () => {
      previous = { skier: position(run.skier), yeti: position(run.yeti) };
      const wasAway = run.yeti.state === "away";
      events.push(...run.step(steering));
      steering.jump = false;
      // The yeti has just appeared: it must not slide from where it was last seen.
      if (wasAway) previous.yeti = position(run.yeti);
    },
    stepSeconds,
    maxFrameSeconds,
  );

  /** Progress of the frame between the last two steps, from 0 to 1. */
  let stepProgress = 1;

  return {
    steering,
    view,
    get stepProgress() {
      return stepProgress;
    },
    get run() {
      return run;
    },
    start(newSeed: string) {
      run = createRun(newSeed);
      previous = { skier: position(run.skier), yeti: position(run.yeti) };
      Object.assign(view.skier, previous.skier);
      Object.assign(view.yeti, previous.yeti);
      steering.jump = false;
    },
    /** Advances the run, and gives what happened during the frame. */
    update(frameSeconds: number): RunEvent[] {
      events = [];
      const progress = advance(frameSeconds);
      stepProgress = progress;
      interpolate(view.skier, previous.skier, position(run.skier), progress);
      interpolate(view.yeti, previous.yeti, position(run.yeti), progress);
      return events;
    },
    stats(): RunStats {
      const { scoring, skier, yeti } = run;
      return {
        score: scoring.score,
        multiplier: scoring.multiplier,
        distance: Math.floor(skier.y),
        hunger: yeti.state === "away" ? hungerLevel(scoring.hungerSeconds) : 1,
        isChased: yeti.state === "chasing",
      };
    },
  };
}

export const session = createSession(useGameStore.getState().seed);
