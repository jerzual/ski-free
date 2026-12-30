import { useFrame } from "@react-three/fiber";
import { cos, positionGeometry, sin, uniform, varying, vec2, vec3 } from "three/tsl";
import { BufferGeometry, Float32BufferAttribute } from "three/webgpu";
import { session } from "../game/session";
import { getMountainRadius, SLOPE } from "./projection";
import { createSnowMaterial } from "./snow-material";

/** Part of the cone to build. Both cut ends are off screen, and so is its back. */
const UPHILL = -30;
const DOWNHILL = 30;
const HALF_TURN = (100 * Math.PI) / 180;
const ROWS = 96;
const COLUMNS = 128;

/** A grid whose positions are an angle around the mountain and a distance downhill. */
function createMountainGeometry() {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row <= ROWS; row++) {
    const dy = UPHILL + ((DOWNHILL - UPHILL) * row) / ROWS;
    for (let column = 0; column <= COLUMNS; column++) {
      const turn = HALF_TURN * ((2 * column) / COLUMNS - 1);
      positions.push(turn, dy, 0);
      normals.push(
        Math.sin(turn) * Math.sin(SLOPE),
        Math.cos(SLOPE),
        Math.cos(turn) * Math.sin(SLOPE),
      );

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
  geometry.setIndex(indices);
  return geometry;
}

const geometry = createMountainGeometry();

// Same maths as `project`, on the GPU because the radius changes all the time.
const mountainRadius = uniform(getMountainRadius());
const turn = positionGeometry.x;
const dy = positionGeometry.y;
const radius = mountainRadius.add(dy.mul(Math.cos(SLOPE))).max(0.01);

const snow = createSnowMaterial(varying(vec2(turn.mul(radius), dy)));
snow.material.positionNode = vec3(
  sin(turn).mul(radius),
  dy.mul(-Math.sin(SLOPE)),
  cos(turn).mul(radius).sub(mountainRadius),
);

/** The mesh stays still while its pattern scrolls, which reads as the mountain turning. */
export function Mountain() {
  useFrame(() => {
    mountainRadius.value = getMountainRadius();
    snow.scrollTo(session.view.skier.x, session.view.skier.y);
  });
  // The real shape is only known by the GPU.
  return <mesh geometry={geometry} material={snow.material} frustumCulled={false} />;
}
