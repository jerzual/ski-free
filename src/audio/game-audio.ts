import { session } from "../game/session";
import { useGameStore } from "../game/store";
import { hungerLevel } from "../game/yeti";
import { direct } from "./director";
import { createAudioEngine, preloadAudio } from "./engine";
import { createSong, FORM } from "./song";
import { useAudioStore } from "./store";

export const audio = createAudioEngine();

/** The events that browsers accept as a permission to play sound. */
const GESTURES = ["pointerdown", "pointerup", "keydown"] as const;

/** Each scene starts the music in its own way. A run is a new scene every time. */
let currentScene = "";
let wasFlying = false;

function enterScene(scene: string, seed: string): void {
  if (scene === "menu") audio.play(createSong(seed), FORM.indexOf("groove"));
  else if (scene === "meal") audio.tapeStop();
  else if (scene === "gameover") audio.play(createSong(seed), FORM.indexOf("breakdown"));
  else {
    // The browser may have accepted a gamepad button, which sends no event.
    audio.unlock();
    audio.play(createSong(seed));
  }
}

/** Follows the game. Call it every frame, once the run has advanced. */
export function updateAudio(isOptionsOpen: boolean): void {
  const { phase, seed, runId, hasMetYeti } = useGameStore.getState();
  const { skier, yeti, scoring } = session.run;
  const isRunning = phase === "playing" || phase === "paused";

  const { multiplier } = scoring;
  const hunger = hungerLevel(scoring.hungerSeconds);
  // First: the scene starts with the right layers.
  audio.setMix(direct({ phase, skier, yeti, multiplier, hunger, hasMetYeti, isOptionsOpen }));

  const scene = !isRunning ? phase : skier.state === "eaten" ? "meal" : `run ${runId}`;
  if (scene !== currentScene) {
    currentScene = scene;
    enterScene(scene, seed);
  }

  if (wasFlying && skier.state === "skiing" && phase === "playing") audio.hit("crash");
  wasFlying = skier.state === "airborne" && skier.launchedBy === "ramp";
}

/** Prepares the sound. Returns a function that disconnects it. */
export function connectAudio(): () => void {
  preloadAudio();
  const unlock = () => audio.unlock();
  const onVisibilityChange = () => audio.setSuspended(document.hidden);
  for (const gesture of GESTURES) window.addEventListener(gesture, unlock);
  document.addEventListener("visibilitychange", onVisibilityChange);
  audio.setPlayerLevels(useAudioStore.getState().levels);
  const unsubscribe = useAudioStore.subscribe(({ levels }) => audio.setPlayerLevels(levels));
  return () => {
    for (const gesture of GESTURES) window.removeEventListener(gesture, unlock);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    unsubscribe();
    audio.stop();
    currentScene = "";
  };
}
