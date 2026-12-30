import { Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { placeSprite } from "../place-sprite";
import { project, SLOPE } from "../projection";

const UP = new Vector3(0, 1, 0);
const right = new Vector3();
const normal = new Vector3();
const downhill = new Vector3();
const basis = new Matrix4();

/** Orientation of a model lying flat on the slope, and facing downhill. */
export function slopeOrientation(turn: number, target: Quaternion): Quaternion {
  right.set(Math.cos(turn), 0, -Math.sin(turn));
  normal.set(Math.sin(turn) * Math.sin(SLOPE), Math.cos(SLOPE), Math.cos(turn) * Math.sin(SLOPE));
  downhill.crossVectors(right, normal);
  return target.setFromRotationMatrix(basis.makeBasis(right, normal, downhill));
}

/** Orientation of a model standing vertically on the slope, and facing downhill. */
export function uprightOrientation(turn: number, target: Quaternion): Quaternion {
  return target.setFromAxisAngle(UP, turn);
}

const point = { x: 0, y: 0, z: 0, turn: 0 };
const unit = { width: 1, height: 1 };

/**
 * Puts the feet of a model on the slope, exactly like a sprite, so that both can be mixed. Its
 * orientation is up to the caller.
 */
export function placeModel(
  object: Parameters<typeof placeSprite>[0],
  dx: number,
  dy: number,
  lift = 0,
): void {
  placeSprite(object, unit, dx, dy, lift);
  // Sprites are flat, and tilted towards the camera.
  object.scale.setScalar(object.scale.x);
  object.rotation.set(0, 0, 0);
}

/** Like `placeModel`, and turns the model to face away from the mountain. */
export function standModel(...[object, dx, dy, lift]: Parameters<typeof placeModel>): void {
  placeModel(object, dx, dy, lift);
  object.rotation.y = project(dx, dy, point).turn;
}
