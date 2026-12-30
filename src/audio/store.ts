import { create } from "zustand";

export interface AudioState {
  /** Browsers block sound until the player clicks or presses a key. */
  isUnlocked: boolean;
}

export const useAudioStore = create<AudioState>()(() => ({ isUnlocked: false }));
