import { config } from "./config";

/** Position on the flat slope, in units: `x` to the right of the screen, `y` downhill. */
export interface Skier {
  state: "skiing" | "airborne" | "crashed";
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
}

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
});

export function launch(skier: Skier, verticalSpeed: number): void {
  skier.state = "airborne";
  skier.verticalSpeed = verticalSpeed;
}

export function crash(skier: Skier): void {
  skier.state = "crashed";
  skier.crashSeconds = config.skier.crashSeconds;
  skier.speed = 0;
  skier.z = 0;
  skier.verticalSpeed = 0;
}

export function stepSkier(skier: Skier, input: SkierInput, dt: number): void {
  const { maxSpeed, acceleration, braking, turnRate, airControl, gravity } = config.skier;

  if (skier.state === "crashed") {
    skier.crashSeconds -= dt;
    if (skier.crashSeconds > 0) return;
    skier.state = "skiing";
    skier.crashSeconds = 0;
    skier.invulnerableSeconds = config.skier.invulnerableSeconds;
    return;
  }

  skier.invulnerableSeconds = Math.max(0, skier.invulnerableSeconds - dt);
  if (skier.state === "skiing" && input.jump) launch(skier, config.skier.jumpVelocity);

  const isAirborne = skier.state === "airborne";
  const rate = isAirborne ? turnRate * airControl : turnRate;
  skier.heading += (input.heading - skier.heading) * (1 - Math.exp(-rate * dt));

  if (isAirborne) {
    skier.verticalSpeed -= gravity * dt;
    skier.z += skier.verticalSpeed * dt;
    if (skier.z <= 0) {
      skier.state = "skiing";
      skier.z = 0;
      skier.verticalSpeed = 0;
    }
  } else {
    const targetSpeed = maxSpeed * Math.max(0, Math.cos(skier.heading));
    skier.speed =
      skier.speed < targetSpeed
        ? Math.min(targetSpeed, skier.speed + acceleration * dt)
        : Math.max(targetSpeed, skier.speed - braking * dt);
  }

  skier.x += Math.sin(skier.heading) * skier.speed * dt;
  skier.y += Math.cos(skier.heading) * skier.speed * dt;
}
