import { config } from "./config";

/** Position on the flat slope, in units: `x` to the right of the screen, `y` downhill. */
export interface Skier {
  state: "skiing" | "airborne" | "crashed" | "eaten";
  x: number;
  y: number;
  /** Height above the ground, and its rate of change. */
  z: number;
  verticalSpeed: number;
  /** Radians: 0 is straight downhill, positive is right. */
  heading: number;
  speed: number;
  /** Time left on the ground after a crash. */
  crashSeconds: number;
  /** Time left during which obstacles are ignored. */
  invulnerableSeconds: number;
  /** What caused the current or last flight. */
  launchedBy: LaunchCause;
  /** Time left before the current trick is complete. */
  trickSeconds: number;
  /** Whether a trick was started during the current or last flight. */
  hasTrick: boolean;
}

export type LaunchCause = "jump" | "ramp" | "bump";

export interface SkierInput {
  heading: number;
  jump: boolean;
}

export const createSkier = (): Skier => ({
  state: "skiing",
  x: 0,
  y: 0,
  z: 0,
  verticalSpeed: 0,
  heading: Math.PI / 2,
  speed: 0,
  crashSeconds: 0,
  invulnerableSeconds: 0,
  launchedBy: "jump",
  trickSeconds: 0,
  hasTrick: false,
});

export function launch(skier: Skier, cause: LaunchCause, verticalSpeed: number): void {
  skier.state = "airborne";
  skier.launchedBy = cause;
  skier.trickSeconds = 0;
  skier.hasTrick = false;
  skier.verticalSpeed = verticalSpeed;
}

export function crash(skier: Skier): void {
  skier.state = "crashed";
  skier.crashSeconds = config.skier.crashSeconds;
  skier.speed = 0;
  skier.z = 0;
  skier.verticalSpeed = 0;
}

/** Full speed is straight down, where the skier can also go into a tuck. */
function targetSpeedAt(heading: number): number {
  const { maxSpeed, tuckExtraSpeed, tuckDegrees } = config.skier;
  const degrees = (Math.abs(heading) * 180) / Math.PI;
  const tuck = tuckExtraSpeed * Math.max(0, 1 - degrees / tuckDegrees);
  return (maxSpeed + tuck) * Math.max(0, Math.cos(heading));
}

export function stepSkier(skier: Skier, input: SkierInput, dt: number): void {
  const { acceleration, braking, turnRate, airControl, gravity } = config.skier;

  if (skier.state === "eaten") return;
  if (skier.state === "crashed") {
    skier.crashSeconds -= dt;
    if (skier.crashSeconds > 0) return;
    skier.state = "skiing";
    skier.crashSeconds = 0;
    skier.invulnerableSeconds = config.skier.invulnerableSeconds;
    return;
  }

  skier.invulnerableSeconds = Math.max(0, skier.invulnerableSeconds - dt);
  if (input.jump) {
    if (skier.state === "skiing") {
      launch(skier, "jump", config.skier.jumpVelocity);
    } else if (skier.launchedBy === "ramp" && !skier.hasTrick) {
      skier.hasTrick = true;
      skier.trickSeconds = config.skier.trickSeconds;
    }
  }

  const isAirborne = skier.state === "airborne";
  const rate = isAirborne ? turnRate * airControl : turnRate;
  skier.heading += (input.heading - skier.heading) * (1 - Math.exp(-rate * dt));

  if (isAirborne) {
    skier.verticalSpeed -= gravity * dt;
    skier.z += skier.verticalSpeed * dt;
    skier.trickSeconds = Math.max(0, skier.trickSeconds - dt);
    if (skier.z <= 0) {
      if (skier.trickSeconds > 0) {
        crash(skier);
        return;
      }
      skier.state = "skiing";
      skier.z = 0;
      skier.verticalSpeed = 0;
    }
  } else {
    const targetSpeed = targetSpeedAt(skier.heading);
    const gain = skier.speed < config.skier.maxSpeed ? acceleration : config.skier.tuckAcceleration;
    skier.speed =
      skier.speed < targetSpeed
        ? Math.min(targetSpeed, skier.speed + gain * dt)
        : Math.max(targetSpeed, skier.speed - braking * dt);
  }

  skier.x += Math.sin(skier.heading) * skier.speed * dt;
  skier.y += Math.cos(skier.heading) * skier.speed * dt;
}
