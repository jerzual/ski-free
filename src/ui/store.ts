import { create } from "zustand";

export type InputDevice = "mouse" | "gamepad";

export interface UiState {
  /** Last device used: decides which control hints are shown. */
  inputDevice: InputDevice;
  setInputDevice(device: InputDevice): void;
}

export const useUiStore = create<UiState>()((set) => ({
  inputDevice: "mouse",
  setInputDevice: (inputDevice) => set({ inputDevice }),
}));
