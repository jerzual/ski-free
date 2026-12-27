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

/**
 * Wraps the flat slope around the mountain, a cone with a vertical axis. This is the only place
 * that knows about its shape. `dx` and `dy` are relative to the skier: to the right, which goes
 * around the mountain, and downhill, along its flank.
 *
 * Distances are exact at the skier's height. Further down the cone is wider, so objects spread
 * apart; further up they get closer together.
 */
export function project(dx: number, dy: number, target: Projected): Projected {
  const turn = dx / mountainRadius;
  const radius = Math.max(0, mountainRadius + Math.cos(SLOPE) * dy);
  target.x = Math.sin(turn) * radius;
  target.y = -Math.sin(SLOPE) * dy;
  target.z = Math.cos(turn) * radius - mountainRadius;
  target.turn = turn;
  return target;
}
