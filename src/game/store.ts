import { create } from "zustand";
import { persist } from "zustand/middleware";
import { initialSeed, normalizeSeed } from "./seed";

export type Phase = "menu" | "playing" | "paused" | "gameover";

/** Values shown in the HUD, copied from the simulation about 10 times per second. */
export interface RunStats {
  score: number;
  multiplier: number;
  distance: number;
  /** From 0 (calm) to 1 (the yeti is starving). */
  hunger: number;
  /** The yeti is after the skier. */
  isChased: boolean;
}

export interface GameState extends RunStats {
  phase: Phase;
  seed: string;
  bestScore: number;
  /** Whether the last run set the best score. */
  isNewBest: boolean;
  /** The yeti is a surprise: nothing may hint at it before it has eaten the player once. */
  hasMetYeti: boolean;
  /** Changes with every run, even on the same seed. */
  runId: number;
  /** Starts a run, on the current seed unless another one is given. */
  start(seed?: string): void;
  pause(): void;
  resume(): void;
  updateStats(stats: Partial<RunStats>): void;
  endRun(): void;
  quit(): void;
}

const newRun: RunStats = {
  score: 0,
  multiplier: 1,
  distance: 0,
  hunger: 0,
  isChased: false,
};

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      ...newRun,
      phase: "menu",
      seed: initialSeed(window.location.search),
      bestScore: 0,
      isNewBest: false,
      hasMetYeti: false,
      runId: 0,
      start: (seed) =>
        set((s) => ({
          ...newRun,
          phase: "playing",
          seed: normalizeSeed(seed) ?? s.seed,
          runId: s.runId + 1,
        })),
      pause: () => set((s) => (s.phase === "playing" ? { phase: "paused" } : s)),
      resume: () => set((s) => (s.phase === "paused" ? { phase: "playing" } : s)),
      updateStats: (stats) => set((s) => (s.phase === "playing" ? stats : s)),
      endRun: () =>
        set((s) =>
          s.phase === "playing"
            ? {
                phase: "gameover",
                hasMetYeti: true,
                isNewBest: s.score > s.bestScore,
                bestScore: Math.max(s.bestScore, s.score),
              }
            : s,
        ),
      quit: () => set({ ...newRun, phase: "menu" }),
    }),
    {
      name: "ski-free",
      version: 1,
      partialize: ({ bestScore, hasMetYeti }) => ({ bestScore, hasMetYeti }),
    },
  ),
);
