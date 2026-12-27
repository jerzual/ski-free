import { config } from "../config";
import { headingFromScreen } from "./heading";

export type InputDevice = "mouse" | "gamepad";

export interface Steering {
  /** Direction the player asks for. Kept as is while no device gives a clear direction. */
  heading: number;
  device: InputDevice;
}

/** The skier starts standing still, across the slope. */
export const createSteering = (): Steering => ({ heading: Math.PI / 2, device: "mouse" });

/** `x` and `y` go from the skier to the cursor, in pixels. */
export function steerWithPointer(steering: Steering, x: number, y: number): void {
  if (Math.hypot(x, y) < config.input.pointerDeadZonePixels) return;
  steering.heading = headingFromScreen(x, y);
  steering.device = "mouse";
}

/** Uses the first pad whose left stick is pushed, so an idle pad never blocks another one. */
export function steerWithGamepads(
  steering: Steering,
  gamepads: readonly (Pick<Gamepad, "axes" | "connected"> | null)[],
): void {
  for (const pad of gamepads) {
    if (!pad?.connected) continue;
    const [x = 0, y = 0] = pad.axes;
    if (Math.hypot(x, y) < config.input.stickDeadZone) continue;
    steering.heading = headingFromScreen(x, y);
    steering.device = "gamepad";
    return;
  }
}
