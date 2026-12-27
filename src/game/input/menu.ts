import { config } from "../config";
import type { Pad } from "./steering";

export interface MenuInput {
  /** Direction currently held: -1 up, 1 down, 0 none. */
  direction: number;
  /** Seconds before a held direction moves again. */
  repeatSeconds: number;
  /** A direction held since before the menu opened, to steer, is ignored until released. */
  isBlocked: boolean;
  backHeld: boolean;
}

export const createMenuInput = (): MenuInput => ({
  direction: 0,
  repeatSeconds: 0,
  isBlocked: false,
  backHeld: false,
});

/** B on Xbox pads, circle on PlayStation pads. */
const BACK_BUTTON = 1;
const UP_BUTTON = 12;
const DOWN_BUTTON = 13;

function readDirection(gamepads: readonly (Pad | null)[]): number {
  for (const pad of gamepads) {
    if (!pad?.connected) continue;
    if (pad.buttons[UP_BUTTON]?.pressed) return -1;
    if (pad.buttons[DOWN_BUTTON]?.pressed) return 1;
    const y = pad.axes[1] ?? 0;
    if (Math.abs(y) >= config.input.menuStickThreshold) return Math.sign(y);
  }
  return 0;
}

/** Reads the D-pad, left stick and back button. Call it every frame, even when no menu is open. */
export function readMenuInput(
  input: MenuInput,
  gamepads: readonly (Pad | null)[],
  dt: number,
  isMenuOpen: boolean,
): { move: number; back: boolean } {
  const { menuRepeatDelaySeconds, menuRepeatSeconds } = config.input;

  const backHeld = gamepads.some((pad) => pad?.connected && pad.buttons[BACK_BUTTON]?.pressed);
  const back = isMenuOpen && backHeld && !input.backHeld;
  input.backHeld = backHeld;

  const direction = readDirection(gamepads);
  const isNew = direction !== input.direction;
  input.direction = direction;
  if (!isMenuOpen) input.isBlocked = direction !== 0;
  else if (isNew) input.isBlocked = false;
  if (direction === 0 || input.isBlocked) return { move: 0, back };

  input.repeatSeconds = isNew ? menuRepeatDelaySeconds : input.repeatSeconds - dt;
  if (isNew) return { move: direction, back };
  if (input.repeatSeconds > 0) return { move: 0, back };
  input.repeatSeconds = menuRepeatSeconds;
  return { move: direction, back };
}
