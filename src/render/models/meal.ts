import type { Object3D } from "three/webgpu";
import { placeModel } from "./place-model";
import { hatFlight, type Held, SKIER_MIDDLE } from "./yeti-pose";

/** Puts the skier in the hands of the yeti, once `object` stands at the feet of the yeti. */
export function holdSkier(object: Object3D, { height, forward, side, turn }: Held): void {
  const size = object.scale.x;
  const angle = turn * Math.PI;
  object.position.x += (side + Math.sin(angle) * SKIER_MIDDLE) * size;
  object.position.y += (height - Math.cos(angle) * SKIER_MIDDLE) * size;
  object.position.z += forward * size;
  object.rotation.z = angle;
}

/** Where the hat lands, in units to the right and downhill. */
const LANDING = { x: 1.7, y: 1.1 };

/** The hat flies out of the mouth, and lands in the snow. */
export function placeHat(hat: Object3D, seconds: number): void {
  const flight = hatFlight(seconds);
  hat.visible = flight !== null;
  if (flight === null) return;
  const lift = (1 - flight) * 2.4 + Math.sin(flight * Math.PI) * 1.2;
  placeModel(hat, LANDING.x * flight, LANDING.y * flight, lift);
  hat.rotation.set((1 - flight) * 9 + 0.35, 0, (1 - flight) * 5 - 0.25);
  // Larger than life: it's the end of the joke.
  hat.scale.multiplyScalar(1.3);
}
