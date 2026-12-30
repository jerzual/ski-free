import { collide } from "./collisions";
import { config } from "./config";
import { createNpcs, type Npc } from "./npcs";
import { createRng } from "./rng";
import {
  addScore,
  breakCombo,
  createScoring,
  findPassed,
  type ScorePlace,
  type Scoring,
  stepCombo,
} from "./scoring";
import { createSkier, type Skier, type SkierInput, stepSkier } from "./skier";
import { createWorld, type World } from "./world";
import { createYeti, stepYeti, type Yeti, type YetiEvent } from "./yeti";

export type RunEvent =
  | { type: "score"; place: ScorePlace; points: number }
  | { type: "crash" | "burp" | YetiEvent };

export interface Run {
  readonly skier: Skier;
  readonly world: World;
  readonly scoring: Scoring;
  readonly yeti: Yeti;
  readonly npcs: readonly Npc[];
  /** True once the skier has been eaten, and the yeti has finished its meal. */
  isOver: boolean;
  /** Advances by one fixed step. The same seed and inputs always give the same run. */
  step(input: SkierInput): RunEvent[];
}

export function createRun(seed: string): Run {
  const dt = config.simulation.stepSeconds;
  const skier = createSkier();
  const world = createWorld(seed);
  const scoring = createScoring();
  const yeti = createYeti();
  // Streams of their own, so that nobody changes the terrain.
  const yetiRng = createRng(seed, "yeti");
  const npcs = createNpcs(createRng(seed, "npcs"));
  world.update(skier.x, skier.y);

  return {
    skier,
    world,
    scoring,
    yeti,
    npcs: npcs.list,
    isOver: false,
    step(input) {
      const events: RunEvent[] = [];
      if (skier.state === "eaten") {
        const { burpSeconds } = config.yeti;
        if (yeti.seconds < burpSeconds && yeti.seconds + dt >= burpSeconds) {
          events.push({ type: "burp" });
        }
        yeti.seconds += dt;
        this.isOver = yeti.seconds >= config.yeti.eatSeconds;
        return events;
      }

      const addEvent = (place: ScorePlace) => {
        const points = addScore(scoring, place.event);
        events.push({ type: "score", place, points });
      };

      const previousY = skier.y;
      const previousState = skier.state;
      stepSkier(skier, input, dt);
      const hasLanded = previousState === "airborne" && skier.state === "skiing";
      if (hasLanded && skier.launchedBy === "ramp") {
        addEvent({ event: skier.hasTrick ? "trick" : "jump", x: skier.x, y: skier.y });
      }

      world.update(skier.x, skier.y);
      collide(skier, world.objects);
      npcs.step(skier, world.objects, dt);
      npcs.collide(skier);

      if (skier.state !== "crashed") {
        for (const place of findPassed(scoring, skier, previousY, world.objects)) addEvent(place);
      } else if (previousState !== "crashed") {
        breakCombo(scoring);
        events.push({ type: "crash" });
      }
      stepCombo(scoring, dt);

      const yetiEvent = stepYeti(yeti, skier, scoring, yetiRng, dt);
      if (yetiEvent) events.push({ type: yetiEvent });
      return events;
    },
  };
}
