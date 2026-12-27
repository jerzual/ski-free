import { config } from "./config";

/** Position on the flat slope, in units: `x` to the right of the screen, `y` downhill. */
export interface Skier {
  x: number;
  y: number;
  /** Radians: 0 is straight downhill, positive is right. */
  heading: number;
  speed: number;
}

export const createSkier = (): Skier => ({ x: 0, y: 0, heading: Math.PI / 2, speed: 0 });

export function stepSkier(skier: Skier, targetHeading: number, dt: number): void {
  const { maxSpeed, acceleration, braking, turnRate } = config.skier;

  skier.heading += (targetHeading - skier.heading) * (1 - Math.exp(-turnRate * dt));

  const targetSpeed = maxSpeed * Math.max(0, Math.cos(skier.heading));
  skier.speed =
    skier.speed < targetSpeed
      ? Math.min(targetSpeed, skier.speed + acceleration * dt)
      : Math.max(targetSpeed, skier.speed - braking * dt);

  skier.x += Math.sin(skier.heading) * skier.speed * dt;
  skier.y += Math.cos(skier.heading) * skier.speed * dt;
}
