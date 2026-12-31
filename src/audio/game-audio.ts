import type { RunEvent } from "../game/run";
import { session } from "../game/session";
import { useGameStore } from "../game/store";
import { hungerLevel } from "../game/yeti";
import { createRunWatcher, cueOf, SILENT_SKIS, skiingSound } from "./cues";
import { direct } from "./director";
import { createAudioEngine, preloadAudio } from "./engine";
import { createSong, FORM } from "./song";
import { useAudioStore } from "./store";

export const audio = createAudioEngine();

/** The events that browsers accept as a permission to play sound. */
const GESTURES = ["pointerdown", "pointerup", "keydown"] as const;

/** Each scene starts the music in its own way. A run is a new scene every time. */
let currentScene = "";
let song = createSong(useGameStore.getState().seed);
let watchRun = createRunWatcher();
let previousHeading = 0;

function enterScene(scene: string, seed: string): void {
  if (song.seed !== seed) song = createSong(seed);
  if (scene === "menu") audio.play(song, FORM.indexOf("groove"));
  else if (scene === "meal") audio.tapeStop();
  else if (scene === "gameover") audio.play(song, FORM.indexOf("breakdown"));
  else {
    // The browser may have accepted a gamepad button, which sends no event.
    audio.unlock();
    audio.play(song);
    watchRun = createRunWatcher();
  }
}

/** Plays the sound of something that happened in the run. */
export function playRunEvent(event: RunEvent): void {
  const { hasMetYeti } = useGameStore.getState();
  const cue = cueOf(event, { run: session.run, song, hasMetYeti });
  if (cue) audio.playCue(cue);
}

/** Follows the game. Call it every frame, once the run has advanced. */
export function updateAudio(isOptionsOpen: boolean, dt: number): void {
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

  if (phase !== "playing") {
    audio.setSkiing(SILENT_SKIS);
    return;
  }
  for (const cue of watchRun(session.run, dt)) {
    audio.playCue(cue);
    // In the music rather than in the effects: it brings the drums back.
    if (cue.type === "land" && cue.cause === "ramp") audio.hit("crash");
  }
  audio.setSkiing(skiingSound(skier, (skier.heading - previousHeading) / Math.max(dt, 0.001)));
  previousHeading = skier.heading;
}

/** Sounds of the buttons and sliders, whatever the device. */
function connectMenus(): () => void {
  let isPointing = false;
  const onPointer = ({ type }: Event) => {
    isPointing = type === "pointerdown";
  };
  const onClick = ({ target }: Event) => {
    if (target instanceof Element && target.closest("button")) audio.playCue({ type: "press" });
  };
  const onFocus = ({ target, relatedTarget }: FocusEvent) => {
    // Not when a menu opens and focuses its first button, nor on a click, which has its own sound.
    const hasMoved = relatedTarget instanceof Element && relatedTarget.closest("[data-menu]");
    if (!isPointing && hasMoved && target instanceof Element && target.closest("[data-menu]")) {
      audio.playCue({ type: "focus" });
    }
  };
  const listeners = [
    ["pointerdown", onPointer],
    ["pointerup", onPointer],
    ["pointercancel", onPointer],
    ["click", onClick],
    ["focusin", onFocus],
  ] as [string, EventListener][];
  // Captured: a click may remove its own button from the page.
  for (const [type, listener] of listeners) document.addEventListener(type, listener, true);
  return () => {
    for (const [type, listener] of listeners) document.removeEventListener(type, listener, true);
  };
}

/** Prepares the sound. Returns a function that disconnects it. */
export function connectAudio(): () => void {
  preloadAudio();
  const unlock = () => audio.unlock();
  const onVisibilityChange = () => audio.setSuspended(document.hidden);
  for (const gesture of GESTURES) window.addEventListener(gesture, unlock);
  document.addEventListener("visibilitychange", onVisibilityChange);
  audio.setPlayerLevels(useAudioStore.getState().levels);
  const disconnectMenus = connectMenus();
  const unsubscribe = useAudioStore.subscribe(({ levels }) => audio.setPlayerLevels(levels));
  return () => {
    for (const gesture of GESTURES) window.removeEventListener(gesture, unlock);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    unsubscribe();
    disconnectMenus();
    audio.stop();
    currentScene = "";
  };
}
