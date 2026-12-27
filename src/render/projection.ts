import { config } from "../game/config";

const radians = (degrees: number) => (degrees * Math.PI) / 180;

const { mountainRadius, cameraDistance } = config.framing;

export const CAMERA_ELEVATION = radians(config.framing.cameraElevationDegrees);

/** Angle of the mountain's flank, from the horizontal. */
export const SLOPE = radians(config.framing.slopeDegrees);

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
  /** Angle around the mountain: 0 faces the camera. */
  turn: number;
}

/** The cone gets wider downhill. */
export function mountainRadiusAt(dy: number): number {
  return Math.max(0.01, mountainRadius + Math.cos(SLOPE) * dy);
}

/**
 * Wraps the flat slope around the mountain, a cone with a vertical axis. This is the only place
 * that knows about its shape. `dx` and `dy` are relative to the skier: to the right, which goes
 * around the mountain, and downhill, along its flank.
 *
 * Both are true distances on the surface at any height. Keeping angles instead would follow the
 * cone more strictly, but objects would visibly spread apart and pinch together while scrolling.
 */
export function project(dx: number, dy: number, target: Projected): Projected {
  const radius = mountainRadiusAt(dy);
  const turn = dx / radius;
  target.x = Math.sin(turn) * radius;
  target.y = -Math.sin(SLOPE) * dy;
  target.z = Math.cos(turn) * radius - mountainRadius;
  target.turn = turn;
  return target;
}
