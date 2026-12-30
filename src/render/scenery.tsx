import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { color, mix, uv } from "three/tsl";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Mesh,
  MeshBasicNodeMaterial,
} from "three/webgpu";
import { config } from "../game/config";
import { createRng } from "../game/rng";
import { session } from "../game/session";
import { palette } from "./palette";
import { CAMERA_ELEVATION } from "./projection";
import { createRange, RANGE_PERIOD, type RangeShape } from "./range";

/** From the camera. Behind the whole mountain. */
const DISTANCE = 200;
const { cameraDistance, cameraFovDegrees } = config.framing;
/** Half the height of the screen, that far away. */
const HALF_HEIGHT = DISTANCE * Math.tan((cameraFovDegrees * Math.PI) / 360);
const BEHIND = DISTANCE - cameraDistance;

/** Enough copies for the widest screens, wherever the range has scrolled to. */
const COPIES = [-2, -1, 0, 1];

/**
 * From the farthest to the nearest. The mountain hides everything but the upper corners of the
 * screen, so that is where the peaks are.
 */
const shapes: (RangeShape & { speed: number })[] = [
  { peaks: [0.5, 0.72], valleys: [0.25, 0.4], spacing: 0.62, snow: 0.42, speed: 0.3 },
  { peaks: [0.22, 0.42], valleys: [0, 0.15], spacing: 0.5, snow: 0.3, speed: 0.22 },
  { peaks: [-0.05, 0.1], valleys: [-0.25, -0.12], spacing: 0.4, snow: 0.18, speed: 0.15 },
];

const sky = new MeshBasicNodeMaterial();
sky.colorNode = mix(color(palette.skyBottom), color(palette.skyTop), uv().y.smoothstep(0.45, 1));

const rangeMaterial = new MeshBasicNodeMaterial({ vertexColors: true });

const ranges = shapes.map((shape, layer) => {
  const positions: number[] = [];
  const colors: number[] = [];
  for (const { tone, triangles } of createRange(createRng("scenery", layer), shape)) {
    const { r, g, b } = new Color(palette.ranges[layer]![tone]);
    // Snow caps are drawn just in front of the rock.
    const z = tone.startsWith("snow") ? 0.02 : 0;
    for (const copy of COPIES) {
      for (const [x, y] of triangles) {
        positions.push(x + copy * RANGE_PERIOD, y, z);
        colors.push(r, g, b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return { geometry, speed: shape.speed };
});

/** Sky and distant mountains. The camera never moves, so they are a flat set facing it. */
export function Scenery() {
  const meshes = useRef<(Mesh | null)[]>([]);

  // Going around the mountain, what is behind it moves the other way from what is in front, and
  // the farther the faster. Real speeds would be distracting, so these are much slower.
  useFrame(() => {
    ranges.forEach(({ speed }, i) => {
      const shift = (session.view.skier.x * speed) / (cameraDistance * (HALF_HEIGHT / DISTANCE));
      const wrapped = ((shift % RANGE_PERIOD) + RANGE_PERIOD) % RANGE_PERIOD;
      const mesh = meshes.current[i];
      if (mesh) mesh.position.x = wrapped;
    });
  });

  return (
    <group
      position={[0, -Math.sin(CAMERA_ELEVATION) * BEHIND, -Math.cos(CAMERA_ELEVATION) * BEHIND]}
      rotation-x={-CAMERA_ELEVATION}
      scale={HALF_HEIGHT}
    >
      <mesh material={sky} position-z={-0.1}>
        {/* A little taller than the screen, as it is a little further than the ranges. */}
        <planeGeometry args={[20, 2.1]} />
      </mesh>
      {ranges.map(({ geometry }, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometry}
          material={rangeMaterial}
          position-z={i * 0.04}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
