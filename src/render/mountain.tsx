import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute } from "three/webgpu";
import { config } from "../game/config";
import { session } from "../game/session";
import { project, SLOPE } from "./projection";
import { createSnowMaterial } from "./snow-material";

/** Part of the cone to build. Both cut ends are off screen, and so is its back. */
const UPHILL = -30;
const DOWNHILL = 30;
const HALF_TURN = (100 * Math.PI) / 180;
const ROWS = 40;
const COLUMNS = 128;

/** The snow surface, with positions on the slope as texture coordinates. */
function createMountainGeometry() {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = { x: 0, y: 0, z: 0, turn: 0 };

  for (let row = 0; row <= ROWS; row++) {
    const dy = UPHILL + ((DOWNHILL - UPHILL) * row) / ROWS;
    for (let column = 0; column <= COLUMNS; column++) {
      const dx = HALF_TURN * config.framing.mountainRadius * ((2 * column) / COLUMNS - 1);
      const { x, y, z, turn } = project(dx, dy, point);
      positions.push(x, y, z);
      normals.push(
        Math.sin(turn) * Math.sin(SLOPE),
        Math.cos(SLOPE),
        Math.cos(turn) * Math.sin(SLOPE),
      );
      uvs.push(dx, dy);

      if (row < ROWS && column < COLUMNS) {
        const i = row * (COLUMNS + 1) + column;
        const below = i + COLUMNS + 1;
        indices.push(i, below, i + 1, i + 1, below, below + 1);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

const geometry = createMountainGeometry();
const snow = createSnowMaterial();

/** The mesh stays still while its pattern scrolls, which reads as the mountain turning. */
export function Mountain() {
  useFrame(() => {
    snow.scrollTo(session.view.x, session.view.y);
  });
  return <mesh geometry={geometry} material={snow.material} />;
}
