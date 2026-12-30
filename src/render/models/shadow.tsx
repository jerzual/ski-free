import type { Ref } from "react";
import { CircleGeometry, type Mesh, MeshBasicNodeMaterial, Quaternion } from "three/webgpu";
import { palette } from "../palette";
import { project, SLOPE } from "../projection";
import { slopeOrientation } from "./place-model";

const material = new MeshBasicNodeMaterial({
  color: palette.shadow,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const geometry = new CircleGeometry(1, 24).rotateX(-Math.PI / 2);

/** Just above the snow, so that the surfaces don't flicker through each other. */
const LIFT = 0.05;

const point = { x: 0, y: 0, z: 0, turn: 0 };
const orientation = new Quaternion();

export function Shadow({ ref }: { ref: Ref<Mesh> }) {
  return <mesh ref={ref} material={material} geometry={geometry} />;
}

/** Lays a shadow on the snow. It gets smaller as what is above goes up. */
export function placeShadow(
  shadow: Mesh,
  dx: number,
  dy: number,
  lift: number,
  radius: number,
): void {
  const { x, y, z, turn } = project(dx, dy, point);
  const outwards = Math.sin(SLOPE) * LIFT;
  shadow.position.set(
    x + Math.sin(turn) * outwards,
    y + Math.cos(SLOPE) * LIFT,
    z + Math.cos(turn) * outwards,
  );
  shadow.quaternion.copy(slopeOrientation(turn, orientation));
  const size = radius / (1 + lift * 0.25);
  shadow.scale.set(size, 1, size / 2);
}
