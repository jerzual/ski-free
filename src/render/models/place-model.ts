import { Matrix4, type Object3D, Quaternion, Vector3 } from "three/webgpu";
import { CAMERA_POSITION, project, SLOPE } from "../projection";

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

/**
 * Models stand on a round surface, which would hide part of their base. They are drawn this much
 * closer to the camera, and shrunk to look exactly the same.
 */
const CLEARANCE = 2.5;

const point = { x: 0, y: 0, z: 0, turn: 0 };

/**
 * Puts the feet of a model on the slope. `dx` and `dy` are relative to the skier, and `lift` is the
 * height above the ground. The orientation is up to the caller.
 */
export function placeModel(object: Object3D, dx: number, dy: number, lift = 0): void {
  const { x, y: groundY, z, turn } = project(dx, dy, point);
  const y = groundY + lift;
  object.rotation.set(0, 0, 0);
  object.visible = Math.abs(turn) < Math.PI / 2;
  if (!object.visible) return;

  const [cameraX, cameraY, cameraZ] = CAMERA_POSITION;
  const distance = Math.hypot(cameraX - x, cameraY - y, cameraZ - z);
  const shift = CLEARANCE / distance;
  object.position.set(
    x + (cameraX - x) * shift,
    y + (cameraY - y) * shift,
    z + (cameraZ - z) * shift,
  );
  object.scale.setScalar(1 - shift);
}

/** Like `placeModel`, and turns the model to face away from the mountain. */
export function standModel(...[object, dx, dy, lift]: Parameters<typeof placeModel>): void {
  placeModel(object, dx, dy, lift);
  object.rotation.y = project(dx, dy, point).turn;
}
