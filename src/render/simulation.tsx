import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import { jumpWithPointer, steerWithGamepads, steerWithPointer } from "../game/input/steering";
import { session } from "../game/session";
import { useUiStore } from "../ui/store";

/** Reads the devices and advances the run, before anything else is updated in the frame. */
export function Simulation() {
  useEffect(() => {
    // The skier is always in the centre of the window.
    const onPointerMove = (event: PointerEvent) =>
      steerWithPointer(
        session.steering,
        event.clientX - window.innerWidth / 2,
        event.clientY - window.innerHeight / 2,
      );
    const onPointerDown = (event: PointerEvent) => {
      if (event.button === 0) jumpWithPointer(session.steering);
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  // A negative priority runs first, and keeps automatic rendering.
  useFrame((_, delta) => {
    steerWithGamepads(session.steering, navigator.getGamepads());
    session.update(delta);

    const { device } = session.steering;
    if (useUiStore.getState().inputDevice !== device) {
      useUiStore.getState().setInputDevice(device);
    }
  }, -1);

  return null;
}
