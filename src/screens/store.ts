import { create } from "zustand";
import type { InputDevice } from "../game/input/steering";
import type { ScorePlace } from "../game/scoring";

export interface Popup extends ScorePlace {
  id: number;
  points: number;
  /** Side of the skier where the reason is shown. */
  side: "left" | "right";
}

/** Older popups make way for new ones. */
const MAX_POPUPS = 6;

export interface UiState {
  /** Last device used: decides which control hints are shown. */
  inputDevice: InputDevice;
  setInputDevice(device: InputDevice): void;
  /** Points shown where they were scored on the slope. */
  popups: Popup[];
  addPopup(points: number, place: ScorePlace, side: Popup["side"]): void;
  removePopup(id: number): void;
  /** Number of crashes to shout about: 0 when there is nothing to show. */
  ouch: number;
  shoutOuch(): void;
  hideOuch(): void;
  /** Whether to tell the player that the yeti gave up. */
  hasEscaped: boolean;
  setEscaped(hasEscaped: boolean): void;
  /** Forgets the messages of the previous run. */
  clearMessages(): void;
}

let nextId = 0;

export const useUiStore = create<UiState>()((set) => ({
  inputDevice: "mouse",
  setInputDevice: (inputDevice) => set({ inputDevice }),
  popups: [],
  addPopup: (points, { event, x, y }, side) =>
    set(({ popups }) => ({
      popups: [...popups, { id: nextId++, points, event, x, y, side }].slice(-MAX_POPUPS),
    })),
  removePopup: (id) => set(({ popups }) => ({ popups: popups.filter((p) => p.id !== id) })),
  ouch: 0,
  shoutOuch: () => set(({ ouch }) => ({ ouch: ouch + 1 })),
  hideOuch: () => set({ ouch: 0 }),
  hasEscaped: false,
  setEscaped: (hasEscaped) => set({ hasEscaped }),
  clearMessages: () => set({ popups: [], ouch: 0, hasEscaped: false }),
}));
