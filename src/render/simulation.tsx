import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { createMenuInput, readMenuInput } from "../game/input/menu";
import { jumpWithPointer, steerWithGamepads, steerWithPointer } from "../game/input/steering";
import type { RunEvent } from "../game/run";
import { session } from "../game/session";
import { useGameStore } from "../game/store";
import { playRunEvent, updateAudio } from "../audio/game-audio";
import { adjustMenuFocus, confirmMenu, moveMenuFocus } from "../screens/menu-focus";
import { useUiStore } from "../screens/store";
import { growMountain } from "./projection";

const STATS_INTERVAL_SECONDS = 0.1;

function announce(event: RunEvent) {
  playRunEvent(event);
  const { addPopup, setEscaped, setShout } = useUiStore.getState();
  if (event.type === "score") {
    // The reason goes on the other side of the skier, so it never covers the points.
    const side = event.place.x > session.run.skier.x ? "left" : "right";
    addPopup(event.points, event.place, side);
  }
  if (event.type === "crash") setShout("Ouch!");
  if (event.type === "burp") setShout("Burp!");
  if (event.type === "yetiLeaves") setEscaped(true);
  if (event.type === "yetiComes") setEscaped(false);
}

/** Reads the devices and advances the run, before anything else is updated in the frame. */
export function Simulation() {
  const currentRun = useRef(0);
  const statsAge = useRef(0);
  const menuInput = useRef(createMenuInput());

  useEffect(() => {
    const { steering } = session;
    const pause = () => useGameStore.getState().pause();
    // The skier is always in the centre of the window.
    const onPointerMove = (event: PointerEvent) =>
      steerWithPointer(
        steering,
        event.clientX - window.innerWidth / 2,
        event.clientY - window.innerHeight / 2,
      );
    const onPointerDown = (event: PointerEvent) => {
      // Clicks on the interface are not jumps.
      if (event.button === 0 && event.target instanceof HTMLCanvasElement) {
        jumpWithPointer(steering);
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    const onGamepadDisconnected = () => {
      if (steering.device === "gamepad") pause();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  // A negative priority runs first, and keeps automatic rendering.
  useFrame((_, delta) => {
    const { steering } = session;
    const game = useGameStore.getState();
    const gamepads = navigator.getGamepads();
    steerWithGamepads(steering, gamepads);
    const menu = readMenuInput(menuInput.current, gamepads, delta, game.phase !== "playing");
    if (menu.move || menu.adjust || menu.back) steering.device = "gamepad";
    if (useUiStore.getState().inputDevice !== steering.device) {
      useUiStore.getState().setInputDevice(steering.device);
    }

    const { isOptionsOpen, setOptionsOpen } = useUiStore.getState();
    if (steering.pause) {
      steering.pause = false;
      if (isOptionsOpen) {
        setOptionsOpen(false);
        return;
      }
      if (game.phase === "playing") game.pause();
      else if (game.phase === "paused") game.resume();
      return;
    }
    if (game.phase !== "playing") {
      const isConfirmed = steering.jump && steering.device === "gamepad";
      steering.jump = false;
      if (menu.move) moveMenuFocus(menu.move);
      else if (menu.adjust) adjustMenuFocus(menu.adjust);
      else if (isConfirmed) confirmMenu();
      else if (menu.back && isOptionsOpen) setOptionsOpen(false);
      else if (menu.back && game.phase === "paused") game.resume();
      else if (menu.back && game.phase === "gameover") game.quit();
      return;
    }

    if (currentRun.current !== game.runId) {
      currentRun.current = game.runId;
      session.start(game.seed);
      useUiStore.getState().clearMessages();
    }
    for (const event of session.update(delta)) announce(event);
    growMountain(session.view.skier.y);

    statsAge.current += delta;
    if (statsAge.current >= STATS_INTERVAL_SECONDS || session.run.isOver) {
      statsAge.current = 0;
      game.updateStats(session.stats());
    }
    if (session.run.isOver) game.endRun();
  }, -1);

  // Same priority, but declared later: it runs once the run has advanced.
  useFrame((_, delta) => updateAudio(useUiStore.getState().isOptionsOpen, delta), -1);

  return null;
}
