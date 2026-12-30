import { config } from "./config";
import { objectRules, type WorldObject } from "./objects";
import { crash, launch, type Place, type Skier } from "./skier";

export const SKIER_HALF_WIDTH = 0.25;
export const SKIER_HALF_DEPTH = 0.1;

function touches(skier: Skier, object: WorldObject): boolean {
  const { halfWidth, halfDepth, height } = objectRules[object.kind];
  return (
    skier.z < height &&
    Math.abs(skier.x - object.x) < halfWidth + SKIER_HALF_WIDTH &&
    Math.abs(skier.y - object.y) < halfDepth + SKIER_HALF_DEPTH
  );
}

/** Crashes the skier into something solid, unless they have just left a crash. */
export function hitObstacle(skier: Skier, obstacle: Place): boolean {
  if (skier.invulnerableSeconds > 0) {
    // Lasts until the skier has left the obstacle, so they can't crash twice on it.
    skier.invulnerableSeconds = Math.max(skier.invulnerableSeconds, 0.1);
    return false;
  }
  crash(skier, obstacle);
  return true;
}

/** Stops the slide after a crash on the next obstacle, not on the one that caused it. */
function stopSliding(skier: Skier, objects: readonly WorldObject[]): void {
  const { crashedInto } = skier;
  const isBlocked = objects.some(
    (object) =>
      objectRules[object.kind].effect === "solid" &&
      (object.x !== crashedInto?.x || object.y !== crashedInto.y) &&
      touches(skier, object),
  );
  if (isBlocked) skier.speed = 0;
}

/** Applies the effect of whatever the skier touches. */
export function collide(skier: Skier, objects: readonly WorldObject[]): void {
  const { maxSpeed, minLaunchSpeed, rampVelocity, bumpVelocity, bumpSpeedLoss } = config.skier;

  if (skier.state === "eaten") return;
  if (skier.state === "crashed") {
    if (skier.speed > 0) stopSliding(skier, objects);
    return;
  }
  for (const object of objects) {
    if (!touches(skier, object)) continue;

    const { effect } = objectRules[object.kind];
    if (effect === "gate") continue;
    if (effect === "solid") {
      if (hitObstacle(skier, object)) return;
    } else if (skier.state === "skiing" && skier.speed >= minLaunchSpeed) {
      if (effect === "ramp") {
        launch(skier, "ramp", rampVelocity * (0.5 + 0.5 * Math.min(1, skier.speed / maxSpeed)));
      } else {
        skier.speed *= 1 - bumpSpeedLoss;
        launch(skier, "bump", bumpVelocity);
      }
    }
  }
}
