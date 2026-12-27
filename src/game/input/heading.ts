import { config } from "../config";

const { cameraElevationDegrees, slopeDegrees } = config.framing;

/** 1 when the camera faces the slope squarely, less when it sees it at an angle. */
const FORESHORTENING = Math.sin(((cameraElevationDegrees + slopeDegrees) * Math.PI) / 180);

/**
 * Turns a direction on screen (x to the right, y down) into a heading on the slope, in radians:
 * 0 is straight downhill, +90° is right and -90° is left. Uphill directions give the nearest side.
 *
 * The camera sees the slope at an angle, which squashes it vertically. Undoing that makes the
 * skier travel towards the cursor instead of beside it.
 */
export function headingFromScreen(x: number, y: number): number {
  if (y <= 0) return x < 0 ? -Math.PI / 2 : Math.PI / 2;
  return Math.atan2(x, y / FORESHORTENING);
}
