import { create } from "zustand";
import type { InputDevice } from "../game/input/steering";

export interface Popup {
  id: number;
  text: string;
}

/** Older popups make way for new ones. */
const MAX_POPUPS = 4;

export interface UiState {
  /** Last device used: decides which control hints are shown. */
  inputDevice: InputDevice;
  setInputDevice(device: InputDevice): void;
  /** Short messages shown above the skier. */
  popups: Popup[];
  addPopup(text: string): void;
  removePopup(id: number): void;
  clearPopups(): void;
}

let nextId = 0;

export const useUiStore = create<UiState>()((set) => ({
  inputDevice: "mouse",
  setInputDevice: (inputDevice) => set({ inputDevice }),
  popups: [],
  addPopup: (text) =>
    set(({ popups }) => ({ popups: [...popups, { id: nextId++, text }].slice(-MAX_POPUPS) })),
  removePopup: (id) => set(({ popups }) => ({ popups: popups.filter((p) => p.id !== id) })),
  clearPopups: () => set({ popups: [] }),
}));
