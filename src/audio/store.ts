import { create } from "zustand";
import { persist } from "zustand/middleware";
import { config } from "../game/config";
import type { PlayerLevels } from "./mixer";

export interface AudioState {
  /** Browsers block sound until the player clicks or presses a key. */
  isUnlocked: boolean;
  /** In percent. */
  levels: PlayerLevels;
  setLevel(name: keyof PlayerLevels, percent: number): void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      isUnlocked: false,
      levels: config.audio.playerLevels,
      setLevel: (name, percent) => {
        const level = Math.min(100, Math.max(0, percent));
        set(({ levels }) => ({ levels: { ...levels, [name]: level } }));
      },
    }),
    { name: "ski-free-audio", version: 1, partialize: ({ levels }) => ({ levels }) },
  ),
);
