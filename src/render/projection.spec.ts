import { Object3D, PerspectiveCamera, Vector3 } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { config } from "../game/config";
import { headingFromScreen } from "../game/input/heading";
import { placeSprite } from "./place-sprite";
import {
  CAMERA_POSITION,
  getMountainRadius,
  growMountain,
  project,
  projectToScreen,
} from "./projection";

const camera = new PerspectiveCamera(config.framing.cameraFovDegrees, 16 / 9, 0.1, 200);
camera.position.set(...CAMERA_POSITION);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();

/** Screen position, from -1 to 1 on both axes, y up. */
function toScreen(dx: number, dy: number) {
  const { x, y, z } = project(dx, dy, { x: 0, y: 0, z: 0, turn: 0 });
  return new Vector3(x, y, z).project(camera);
}

/** Half-width of the mountain on screen, for a band of screen heights. */
function halfWidth(minY: number, maxY: number) {
  let width = 0;
  for (let dy = -30; dy <= 30; dy += 0.25) {
    for (let dx = 0; dx <= 60; dx += 0.5) {
      const { x, y } = toScreen(dx, dy);
      if (y >= minY && y <= maxY) width = Math.max(width, x);
    }
  }
  return width;
}

afterEach(() => growMountain(0));

it("grows the mountain during a run, and leaves some sky", () => {
  const widths = [0, 1000, 1e6].map((distance) => {
    growMountain(distance);
    return halfWidth(0.9, 1);
  });
  expect(widths).toEqual([...widths].sort((a, b) => a - b));
  expect(widths[2]!).toBeLessThan(0.95);
  expect(getMountainRadius()).toBeCloseTo(config.framing.maxMountainRadius);
  // The skier must stay in the centre, and see as far ahead.
  expect(toScreen(0, 0).y).toBeCloseTo(0);
  expect(toScreen(0, 12).y).toBeGreaterThan(-1);
});

describe("framing", () => {
  it("keeps the skier in the centre of the screen", () => {
    const { x, y } = toScreen(0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });

  it("fills the full height of the screen with the mountain", () => {
    expect(toScreen(0, -30).y).toBeGreaterThan(1);
    expect(toScreen(0, 30).y).toBeLessThan(-1);
  });

  it("shows the sky on the sides only, more at the top than at the bottom", () => {
    expect(halfWidth(0.9, 1)).toBeGreaterThan(0.5);
    expect(halfWidth(0.9, 1)).toBeLessThan(0.75);
    expect(halfWidth(-1, -0.9)).toBeGreaterThan(1);
  });

  it("hides the yeti where it appears and where it is lost", () => {
    expect(toScreen(0, -config.yeti.spawnDistance).y).toBeGreaterThan(1);
  });

  it("shows at least 12 units ahead of the skier", () => {
    expect(toScreen(0, 12).y).toBeGreaterThan(-1);
  });
});

it("keeps objects in line while they scroll from the bottom to the top of the screen", () => {
  for (const dx of [5, 10, 15]) {
    expect(toScreen(dx, 13).x / toScreen(dx, -16).x).toBeLessThan(1.35);
  }
});

it("sends the skier where the player points", () => {
  for (const degrees of [-60, -30, 0, 30, 60]) {
    const angle = (degrees * Math.PI) / 180;
    const heading = headingFromScreen(Math.sin(angle), Math.cos(angle));
    const { x, y } = toScreen(Math.sin(heading) * 0.01, Math.cos(heading) * 0.01);
    expect(Math.atan2(x * camera.aspect, -y)).toBeCloseTo(angle, 2);
  }
});

it("finds the same place on screen as the camera", () => {
  for (const [dx, dy, lift] of [
    [0, 0, 0],
    [6, 8, 1.5],
    [-14, -10, 3],
  ] as const) {
    const { x, y, z } = project(dx, dy, { x: 0, y: 0, z: 0, turn: 0 });
    const expected = new Vector3(x, y + lift, z).project(camera);
    const actual = projectToScreen(dx, dy, lift);
    expect(actual.x / camera.aspect).toBeCloseTo(expected.x);
    expect(actual.y).toBeCloseTo(expected.y);
  }
});

describe("placeSprite", () => {
  const sprite = { width: 2, height: 4 };

  it("draws a sprite where it stands, although it is moved towards the camera", () => {
    const object = new Object3D();
    placeSprite(object, sprite, 12, 5);
    object.updateMatrixWorld();
    const base = object.localToWorld(new Vector3(0, 0, 0)).project(camera);
    const expected = toScreen(12, 5);
    expect(base.x).toBeCloseTo(expected.x);
    expect(base.y).toBeCloseTo(expected.y);
  });

  it("keeps sprites upright and undistorted on the sides", () => {
    const object = new Object3D();
    placeSprite(object, sprite, 25, -8);
    object.updateMatrixWorld();
    const corner = (x: number, y: number) =>
      object.localToWorld(new Vector3(x, y, 0)).project(camera);
    const [base, top, right] = [corner(0, 0), corner(0, 1), corner(1, 0)];
    expect(top.x).toBeCloseTo(base.x);
    expect(right.y).toBeCloseTo(base.y);
    expect((top.y - base.y) / ((right.x - base.x) * camera.aspect)).toBeCloseTo(2);
  });

  it("hides sprites behind the mountain", () => {
    const object = new Object3D();
    placeSprite(object, sprite, config.framing.mountainRadius * 2, 0);
    expect(object.visible).toBe(false);
  });
});
