import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { jumpWithPointer, steerWithGamepads, steerWithPointer } from "../game/input/steering";
import type { RunEvent } from "../game/run";
import type { ScoreEvent } from "../game/scoring";
import { session } from "../game/session";
import { useGameStore } from "../game/store";
import { useUiStore } from "../ui/store";

const STATS_INTERVAL_SECONDS = 0.1;

const labels: Record<ScoreEvent, string> = {
  nearMiss: "Close one!",
  gate: "Gate!",
  jump: "Air time!",
  trick: "Sick trick!",
};

function announce(event: RunEvent) {
  const { addPopup } = useUiStore.getState();
  if (event.type === "score") addPopup(`${labels[event.event]} +${event.points}`);
  if (event.type === "yetiLeaves") addPopup("You lost the yeti!");
}

/** Lets the gamepad press the focused button of a menu, or its first one. */
function confirmMenu() {
  const focused = document.activeElement;
  const button =
    focused instanceof HTMLButtonElement
      ? focused
      : document.querySelector<HTMLButtonElement>("[data-menu] button");
  button?.click();
}

/** Reads the devices and advances the run, before anything else is updated in the frame. */
export function Simulation() {
  const currentRun = useRef(0);
  const statsAge = useRef(0);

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
    steerWithGamepads(steering, navigator.getGamepads());
    if (useUiStore.getState().inputDevice !== steering.device) {
      useUiStore.getState().setInputDevice(steering.device);
    }

    const game = useGameStore.getState();
    if (steering.pause) {
      steering.pause = false;
      if (game.phase === "playing") game.pause();
      else if (game.phase === "paused") game.resume();
      return;
    }
    if (game.phase !== "playing") {
      if (steering.jump && steering.device === "gamepad") confirmMenu();
      steering.jump = false;
      return;
    }

    if (currentRun.current !== game.runId) {
      currentRun.current = game.runId;
      session.start(game.seed);
      useUiStore.getState().clearPopups();
    }
    for (const event of session.update(delta)) announce(event);

    statsAge.current += delta;
    if (statsAge.current >= STATS_INTERVAL_SECONDS || session.run.isOver) {
      statsAge.current = 0;
      game.updateStats(session.stats());
    }
    if (session.run.isOver) game.endRun();
  }, -1);

  return null;
}
