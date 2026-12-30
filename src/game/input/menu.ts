import { config } from "../config";
import type { Pad } from "./steering";

/** Buttons of the D-pad, and what they do: change control, or adjust the current one. */
const DIRECTIONS = {
  up: { button: 12, move: -1, adjust: 0 },
  down: { button: 13, move: 1, adjust: 0 },
  left: { button: 14, move: 0, adjust: -1 },
  right: { button: 15, move: 0, adjust: 1 },
} as const;
const DIRECTION_NAMES = Object.keys(DIRECTIONS) as Direction[];

type Direction = keyof typeof DIRECTIONS;

export interface MenuInput {
  /** Direction currently held. */
  direction: Direction | null;
  /** Seconds before a held direction moves again. */
  repeatSeconds: number;
  /** A direction held since before the menu opened, to steer, is ignored until released. */
  isBlocked: boolean;
  backHeld: boolean;
}

export const createMenuInput = (): MenuInput => ({
  direction: null,
  repeatSeconds: 0,
  isBlocked: false,
  backHeld: false,
});

/** B on Xbox pads, circle on PlayStation pads. */
const BACK_BUTTON = 1;

function readDirection(gamepads: readonly (Pad | null)[]): Direction | null {
  for (const pad of gamepads) {
    if (!pad?.connected) continue;
    const held = DIRECTION_NAMES.find((name) => pad.buttons[DIRECTIONS[name].button]?.pressed);
    if (held) return held;
    const [x = 0, y = 0] = pad.axes;
    if (Math.max(Math.abs(x), Math.abs(y)) < config.input.menuStickThreshold) continue;
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? "left" : "right";
    return y < 0 ? "up" : "down";
  }
  return null;
}

/** Reads the D-pad, left stick and back button. Call it every frame, even when no menu is open. */
export function readMenuInput(
  input: MenuInput,
  gamepads: readonly (Pad | null)[],
  dt: number,
  isMenuOpen: boolean,
): { move: number; adjust: number; back: boolean } {
  const { menuRepeatDelaySeconds, menuRepeatSeconds } = config.input;

  const backHeld = gamepads.some((pad) => pad?.connected && pad.buttons[BACK_BUTTON]?.pressed);
  const back = isMenuOpen && backHeld && !input.backHeld;
  input.backHeld = backHeld;

  const direction = readDirection(gamepads);
  const isNew = direction !== input.direction;
  input.direction = direction;
  if (!isMenuOpen) input.isBlocked = direction !== null;
  else if (isNew) input.isBlocked = false;
  const idle = { move: 0, adjust: 0, back };
  if (direction === null || input.isBlocked) return idle;
  const { move, adjust } = DIRECTIONS[direction];

  input.repeatSeconds = isNew ? menuRepeatDelaySeconds : input.repeatSeconds - dt;
  if (isNew) return { move, adjust, back };
  if (input.repeatSeconds > 0) return idle;
  input.repeatSeconds = menuRepeatSeconds;
  return { move, adjust, back };
}
