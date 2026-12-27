import { config } from "../config";
import { headingFromScreen } from "./heading";

export type InputDevice = "mouse" | "gamepad";

export interface Steering {
  /** Direction the player asks for. Kept as is while no device gives a clear direction. */
  heading: number;
  device: InputDevice;
  /** Set once per press, until the simulation consumes it. */
  jump: boolean;
  /** Tells a new press of the gamepad button from one that is held. */
  gamepadJumpHeld: boolean;
}

/** The skier starts standing still, across the slope. */
export const createSteering = (): Steering => ({
  heading: Math.PI / 2,
  device: "mouse",
  jump: false,
  gamepadJumpHeld: false,
});

/** `x` and `y` go from the skier to the cursor, in pixels. */
export function steerWithPointer(steering: Steering, x: number, y: number): void {
  if (Math.hypot(x, y) < config.input.pointerDeadZonePixels) return;
  steering.heading = headingFromScreen(x, y);
  steering.device = "mouse";
}

export function jumpWithPointer(steering: Steering): void {
  steering.jump = true;
  steering.device = "mouse";
}

type Pad = Pick<Gamepad, "axes" | "connected"> & {
  buttons: readonly Pick<GamepadButton, "pressed">[];
};

/** A on Xbox pads, cross on PlayStation pads. */
const JUMP_BUTTON = 0;

/** Uses the first pad whose left stick is pushed, so an idle pad never blocks another one. */
export function steerWithGamepads(steering: Steering, gamepads: readonly (Pad | null)[]): void {
  const jumpHeld = gamepads.some((pad) => pad?.connected && pad.buttons[JUMP_BUTTON]?.pressed);
  if (jumpHeld && !steering.gamepadJumpHeld) {
    steering.jump = true;
    steering.device = "gamepad";
  }
  steering.gamepadJumpHeld = jumpHeld;

  for (const pad of gamepads) {
    if (!pad?.connected) continue;
    const [x = 0, y = 0] = pad.axes;
    if (Math.hypot(x, y) < config.input.stickDeadZone) continue;
    steering.heading = headingFromScreen(x, y);
    steering.device = "gamepad";
    return;
  }
}
