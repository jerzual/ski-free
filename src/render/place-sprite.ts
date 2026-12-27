import type { Object3D } from "three/webgpu";
import { CAMERA_ELEVATION, CAMERA_POSITION, project } from "./projection";
import type { Sprite } from "./sprites";

/**
 * A sprite is flat but stands on a round surface, which would hide part of its base. Sprites are
 * drawn this much closer to the camera, and shrunk to look exactly the same.
 */
const CLEARANCE = 2.5;

const point = { x: 0, y: 0, z: 0, turn: 0 };

/**
 * Stands a sprite on the slope, facing the camera. `dx` and `dy` are relative to the skier, and
 * `lift` is the height above the ground.
 */
export function placeSprite(
  object: Object3D,
  sprite: Pick<Sprite, "width" | "height">,
  dx: number,
  dy: number,
  lift = 0,
  mirrored = false,
): void {
  const { x, y: groundY, z, turn } = project(dx, dy, point);
  const y = groundY + lift;
  object.visible = Math.abs(turn) < Math.PI / 2;
  if (!object.visible) return;

  const [cameraX, cameraY, cameraZ] = CAMERA_POSITION;
  const distance = Math.hypot(cameraX - x, cameraY - y, cameraZ - z);
  const shift = CLEARANCE / distance;
  const scale = 1 - shift;

  object.position.set(
    x + (cameraX - x) * shift,
    y + (cameraY - y) * shift,
    z + (cameraZ - z) * shift,
  );
  object.rotation.x = -CAMERA_ELEVATION;
  object.scale.set(sprite.width * scale * (mirrored ? -1 : 1), sprite.height * scale, 1);
}
