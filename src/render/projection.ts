import { config } from "../game/config";

const { drumRadius, drumWidth, cameraDistance, cameraElevationDegrees } = config.framing;

export const CAMERA_ELEVATION = (cameraElevationDegrees * Math.PI) / 180;

/** The skier's feet are always at the origin, which the camera looks at. */
export const CAMERA_POSITION: [number, number, number] = [
  0,
  Math.sin(CAMERA_ELEVATION) * cameraDistance,
  Math.cos(CAMERA_ELEVATION) * cameraDistance,
];

export interface Projected {
  x: number;
  y: number;
  z: number;
  /** Rotation around the x axis that lays an object flat on the drum. */
  tilt: number;
}

/**
 * Wraps the flat slope around the drum. This is the only place that knows about the curve.
 * `dx` and `dy` are relative to the skier: right, and downhill (towards the camera).
 */
export function project(dx: number, dy: number, target: Projected): Projected {
  const tilt = dy / drumRadius;
  target.x = dx;
  target.y = (Math.cos(tilt) - 1) * drumRadius;
  target.z = Math.sin(tilt) * drumRadius;
  target.tilt = tilt;
  return target;
}

const EDGE_FADE = 2;

/** Shrinks objects near the cut ends of the drum, so they don't pop in and out. */
export function edgeScale(dx: number): number {
  const distance = drumWidth / 2 - Math.abs(dx);
  return Math.min(1, Math.max(0, distance / EDGE_FADE));
}
