import { create } from "zustand";
import type { InputDevice } from "../game/input/steering";

export interface UiState {
  /** Last device used: decides which control hints are shown. */
  inputDevice: InputDevice;
  setInputDevice(device: InputDevice): void;
}

export const useUiStore = create<UiState>()((set) => ({
  inputDevice: "mouse",
  setInputDevice: (inputDevice) => set({ inputDevice }),
}));
