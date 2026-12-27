import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute } from "three/webgpu";
import { config } from "../game/config";
import { session } from "../game/session";
import { project } from "./projection";
import { createSnowMaterial } from "./snow-material";

/** Part of the drum to build, in units from the skier. The rest is never on screen. */
const UPHILL = -45;
const DOWNHILL = 25;
const ROWS = 140;

/** The surface of the drum, with positions on the slope as texture coordinates. */
function createDrumGeometry() {
  const half = config.framing.drumWidth / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = { x: 0, y: 0, z: 0, tilt: 0 };

  for (let row = 0; row <= ROWS; row++) {
    const dy = UPHILL + ((DOWNHILL - UPHILL) * row) / ROWS;
    for (const dx of [-half, half]) {
      const { x, y, z, tilt } = project(dx, dy, point);
      positions.push(x, y, z);
      normals.push(0, Math.cos(tilt), Math.sin(tilt));
      uvs.push(dx, dy);
    }
    if (row < ROWS) {
      const i = row * 2;
      indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

const geometry = createDrumGeometry();
const snow = createSnowMaterial();

export function Drum() {
  useFrame(() => {
    snow.scrollTo(session.view.x, session.view.y);
  });
  return <mesh geometry={geometry} material={snow.material} />;
}
