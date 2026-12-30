import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  MeshBasicNodeMaterial,
} from "three/webgpu";
import { session } from "../game/session";
import { palette } from "./palette";
import { project, SLOPE } from "./projection";
import { createTrail, MAX_TRAIL_POINTS, type TrailPoint } from "./trail";

/** Edges of the track of each ski, in units from the middle. */
const SKIS = [
  [-0.24, -0.12],
  [0.12, 0.24],
] as const;
/** Just above the snow, so that the surfaces don't flicker through each other. */
const LIFT = 0.04;
const MAX_QUADS = MAX_TRAIL_POINTS * SKIS.length;

const positions = new BufferAttribute(new Float32Array(MAX_QUADS * 4 * 3), 3);
positions.setUsage(DynamicDrawUsage);

const geometry = new BufferGeometry();
geometry.setAttribute("position", positions);
geometry.setIndex(
  Array.from({ length: MAX_QUADS }, (_, quad) =>
    [0, 1, 2, 2, 1, 3].map((corner) => quad * 4 + corner),
  ).flat(),
);

const material = new MeshBasicNodeMaterial({
  color: palette.track,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  side: DoubleSide,
});

const projected = { x: 0, y: 0, z: 0, turn: 0 };

/** Writes a point at the given distance from the middle of the trail, across the skis. */
function writeVertex(index: number, { x, y, heading }: TrailPoint, across: number) {
  const { skier } = session.view;
  project(
    x + Math.cos(heading) * across - skier.x,
    y - Math.sin(heading) * across - skier.y,
    projected,
  );
  const outwards = Math.sin(SLOPE) * LIFT;
  positions.setXYZ(
    index,
    projected.x + Math.sin(projected.turn) * outwards,
    projected.y + Math.cos(SLOPE) * LIFT,
    projected.z + Math.cos(projected.turn) * outwards,
  );
}

/** The marks left by the skis, which scroll away with the slope. */
export function SkiTracks() {
  const trail = useRef(createTrail());
  const run = useRef(session.run);

  useFrame(() => {
    const { points, record, clear } = trail.current;
    if (run.current !== session.run) {
      run.current = session.run;
      clear();
    }
    const { state, heading } = session.run.skier;
    record(session.view.skier.x, session.view.skier.y, heading, state === "skiing");

    let vertex = 0;
    points.forEach((point, i) => {
      const previous = points[i - 1];
      if (!previous || !point.isJoined) return;
      for (const [left, right] of SKIS) {
        writeVertex(vertex++, previous, left);
        writeVertex(vertex++, previous, right);
        writeVertex(vertex++, point, left);
        writeVertex(vertex++, point, right);
      }
    });
    positions.needsUpdate = true;
    geometry.setDrawRange(0, (vertex / 4) * 6);
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
