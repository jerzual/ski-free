import { beforeEach, expect, it } from "vitest";
import { useGameStore } from "./store";

const game = () => useGameStore.getState();

beforeEach(() => useGameStore.setState(useGameStore.getInitialState(), true));

it("starts a run on the given seed, or keeps the current one", () => {
  game().start("alps");
  expect(game()).toMatchObject({ phase: "playing", seed: "alps" });
  game().start();
  expect(game().seed).toBe("alps");
});

it("resets the previous run but keeps the best score", () => {
  game().start();
  game().updateStats({ score: 120, multiplier: 3, hunger: 0.5, distance: 900 });
  game().endRun();
  expect(game()).toMatchObject({ phase: "gameover", score: 120, bestScore: 120 });

  game().start();
  expect(game()).toMatchObject({ score: 0, multiplier: 1, hunger: 0, distance: 0 });
  game().updateStats({ score: 10 });
  game().endRun();
  expect(game().bestScore).toBe(120);
});

it("ignores transitions that make no sense in the current phase", () => {
  game().pause();
  game().resume();
  game().endRun();
  game().updateStats({ score: 50 });
  expect(game()).toMatchObject({ phase: "menu", score: 0 });

  game().start();
  game().pause();
  game().updateStats({ score: 50 });
  expect(game()).toMatchObject({ phase: "paused", score: 0 });
  game().resume();
  expect(game().phase).toBe("playing");
});

it("saves only the best score and whether the yeti was met", () => {
  game().start();
  game().updateStats({ score: 75 });
  game().endRun();
  expect(JSON.parse(localStorage.getItem("ski-free")!).state).toEqual({
    bestScore: 75,
    hasMetYeti: true,
  });
});

it("keeps the yeti secret until it has eaten the player", () => {
  game().start();
  expect(game().hasMetYeti).toBe(false);
  game().quit();
  expect(game().hasMetYeti).toBe(false);
  game().start();
  game().endRun();
  game().start();
  expect(game().hasMetYeti).toBe(true);
});
