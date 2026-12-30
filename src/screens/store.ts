import { create } from "zustand";
import type { InputDevice } from "../game/input/steering";
import type { ScorePlace } from "../game/scoring";

export interface Popup extends ScorePlace {
  id: number;
  points: number;
  /** Side of the skier where the reason is shown. */
  side: "left" | "right";
}

export type Shout = "Ouch!" | "Burp!";

/** Older popups make way for new ones. */
const MAX_POPUPS = 6;

export interface UiState {
  /** Last device used: decides which control hints are shown. */
  inputDevice: InputDevice;
  setInputDevice(device: InputDevice): void;
  isOptionsOpen: boolean;
  setOptionsOpen(isOpen: boolean): void;
  /** Seed being typed on the title screen, kept while the options are open. */
  seedDraft: string | null;
  setSeedDraft(seed: string | null): void;
  /** Points shown where they were scored on the slope. */
  popups: Popup[];
  addPopup(points: number, place: ScorePlace, side: Popup["side"]): void;
  removePopup(id: number): void;
  /** Noise made by a character in the centre. */
  shout: { id: number; text: Shout } | null;
  setShout(text: Shout | null): void;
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
  isOptionsOpen: false,
  setOptionsOpen: (isOptionsOpen) => set({ isOptionsOpen }),
  seedDraft: null,
  setSeedDraft: (seedDraft) => set({ seedDraft }),
  popups: [],
  addPopup: (points, { event, x, y }, side) =>
    set(({ popups }) => ({
      popups: [...popups, { id: nextId++, points, event, x, y, side }].slice(-MAX_POPUPS),
    })),
  removePopup: (id) => set(({ popups }) => ({ popups: popups.filter((p) => p.id !== id) })),
  shout: null,
  setShout: (text) => set({ shout: text && { id: nextId++, text } }),
  hasEscaped: false,
  setEscaped: (hasEscaped) => set({ hasEscaped }),
  clearMessages: () => set({ popups: [], shout: null, hasEscaped: false }),
}));
