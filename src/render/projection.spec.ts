import { PerspectiveCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { config } from "../game/config";
import { headingFromScreen } from "../game/input/heading";
import { CAMERA_POSITION, edgeScale, project } from "./projection";

const camera = new PerspectiveCamera(config.framing.cameraFovDegrees, 16 / 9, 0.1, 200);
camera.position.set(...CAMERA_POSITION);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();

/** Screen position, from -1 to 1 on both axes, y up. */
function toScreen(dx: number, dy: number) {
  const { x, y, z } = project(dx, dy, { x: 0, y: 0, z: 0, tilt: 0 });
  return new Vector3(x, y, z).project(camera);
}

it("keeps the skier in the centre of the screen", () => {
  const { x, y } = toScreen(0, 0);
  expect(x).toBeCloseTo(0);
  expect(y).toBeCloseTo(0);
});

it("fills the bottom three quarters of the screen with the drum", () => {
  const heights = Array.from({ length: 600 }, (_, i) => toScreen(0, -i / 10).y);
  expect((Math.max(...heights) + 1) / 2).toBeCloseTo(0.75, 2);
});

it("sends the skier where the player points", () => {
  for (const degrees of [-60, -30, 0, 30, 60]) {
    const angle = (degrees * Math.PI) / 180;
    const heading = headingFromScreen(Math.sin(angle), Math.cos(angle));
    const { x, y } = toScreen(Math.sin(heading) * 0.01, Math.cos(heading) * 0.01);
    expect(Math.atan2(x * camera.aspect, -y)).toBeCloseTo(angle, 2);
  }
});

it("shrinks objects to nothing at the cut ends", () => {
  expect(edgeScale(0)).toBe(1);
  expect(edgeScale(config.framing.drumWidth / 2)).toBe(0);
  expect(edgeScale(-1000)).toBe(0);
});
