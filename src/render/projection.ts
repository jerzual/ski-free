import { config } from "../game/config";

const radians = (degrees: number) => (degrees * Math.PI) / 180;

const { cameraDistance, cameraFovDegrees } = config.framing;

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

/** Radius of the cone at the skier's height, which grows during a run. */
let mountainRadius: number = config.framing.mountainRadius;

export const getMountainRadius = () => mountainRadius;

/** Grows the mountain with the distance covered: fast enough to matter, too slow to be noticed. */
export function growMountain(distance: number): void {
  const { mountainRadius: start, maxMountainRadius: end, growthDistance } = config.framing;
  mountainRadius = end - (end - start) * Math.exp(-Math.max(0, distance) / growthDistance);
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

const point: Projected = { x: 0, y: 0, z: 0, turn: 0 };

/**
 * Where a point of the slope is on screen, `lift` units above the snow. From the centre of the
 * screen, y up, in half screen heights: 1 is the top edge.
 */
export function projectToScreen(dx: number, dy: number, lift = 0): { x: number; y: number } {
  const { x, y: groundY, z } = project(dx, dy, point);
  const y = groundY + lift;
  const depth = cameraDistance - y * Math.sin(CAMERA_ELEVATION) - z * Math.cos(CAMERA_ELEVATION);
  const up = y * Math.cos(CAMERA_ELEVATION) - z * Math.sin(CAMERA_ELEVATION);
  const scale = 1 / (depth * Math.tan(radians(cameraFovDegrees) / 2));
  return { x: x * scale, y: up * scale };
}
