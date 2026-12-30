import { type GameState, useGameStore } from "../game/store";
import { createAudioEngine, preloadAudio } from "./engine";
import { createSong } from "./song";

export const audio = createAudioEngine();

/** The events that browsers accept as a permission to play sound. */
const GESTURES = ["pointerdown", "pointerup", "keydown"] as const;

function follow(game: GameState, previous: GameState): void {
  if (game.runId !== previous.runId) {
    audio.play(createSong(game.seed));
  } else if (game.phase !== previous.phase) {
    if (game.phase === "playing" || game.phase === "paused") {
      audio.setPaused(game.phase === "paused");
    } else {
      audio.stop();
    }
  }
}

/** Plays the music of the game. Returns a function that disconnects it. */
export function connectAudio(): () => void {
  preloadAudio();
  const unlock = () => audio.unlock();
  for (const gesture of GESTURES) window.addEventListener(gesture, unlock);
  const unsubscribe = useGameStore.subscribe(follow);
  return () => {
    for (const gesture of GESTURES) window.removeEventListener(gesture, unlock);
    unsubscribe();
    audio.stop();
  };
}
