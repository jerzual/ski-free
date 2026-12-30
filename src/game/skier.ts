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
  /** Direction of the slide after a crash, like `heading`. */
  slideHeading: number;
  /** Place of the obstacle that caused the last crash, if any. */
  crashedInto: Place | null;
  /** Time left during which obstacles are ignored. */
  invulnerableSeconds: number;
  /** What caused the current or last flight. */
  launchedBy: LaunchCause;
  /** Time left before the current trick is complete. */
  trickSeconds: number;
  /** Whether a trick was started during the current or last flight. */
  hasTrick: boolean;
}

export interface Place {
  x: number;
  y: number;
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
  slideHeading: 0,
  crashedInto: null,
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

/** The skier falls, and slides on past the obstacle. */
export function crash(skier: Skier, obstacle: Place | null = null): void {
  const { crashSeconds, crashSpeedKept, crashDeflection } = config.skier;
  skier.state = "crashed";
  skier.crashSeconds = crashSeconds;
  skier.speed *= crashSpeedKept;
  skier.verticalSpeed = Math.min(0, skier.verticalSpeed);
  skier.crashedInto = obstacle && { x: obstacle.x, y: obstacle.y };
  const side = obstacle ? Math.sign(skier.x - obstacle.x) : 0;
  // Always mostly downhill.
  skier.slideHeading = skier.heading * 0.6 + side * crashDeflection;
}

function stepCrash(skier: Skier, dt: number): void {
  const { gravity, slideBraking, invulnerableSeconds } = config.skier;
  if (skier.z > 0) {
    skier.verticalSpeed -= gravity * dt;
    skier.z = Math.max(0, skier.z + skier.verticalSpeed * dt);
  }
  skier.speed = Math.max(0, skier.speed - slideBraking * dt);
  move(skier, skier.slideHeading, dt);

  skier.crashSeconds -= dt;
  if (skier.crashSeconds > 0) return;
  skier.state = "skiing";
  skier.crashSeconds = 0;
  skier.speed = 0;
  skier.z = 0;
  skier.verticalSpeed = 0;
  skier.invulnerableSeconds = invulnerableSeconds;
}

function move(skier: Skier, heading: number, dt: number): void {
  skier.x += Math.sin(heading) * skier.speed * dt;
  skier.y += Math.cos(heading) * skier.speed * dt;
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
    stepCrash(skier, dt);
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
        skier.z = 0;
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

  move(skier, skier.heading, dt);
}
