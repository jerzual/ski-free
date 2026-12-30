import { attribute, positionLocal } from "three/tsl";
import {
  BackSide,
  type BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicNodeMaterial,
  type Object3D,
  Vector3,
} from "three/webgpu";
import { palette } from "../palette";
import { createToonMaterial } from "../toon-material";

/** Shared by all models: their colours are on the vertices. */
export const modelMaterial = createToonMaterial("white");
modelMaterial.vertexColors = true;

/** In units. */
const OUTLINE_WIDTH = 0.045;

const outlineMaterial = new MeshBasicNodeMaterial({ color: palette.outline, side: BackSide });
outlineMaterial.positionNode = positionLocal.add(
  attribute<"vec3">("outward", "vec3").mul(OUTLINE_WIDTH),
);

/**
 * Direction in which each corner moves to grow the shape by one unit on all sides. Faces have hard
 * edges, so their own normals would tear the outline apart at the corners.
 */
export function addOutward(geometry: BufferGeometry): void {
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const key = (v: Vector3) =>
    v
      .toArray()
      .map((value) => Math.round(value * 1000))
      .join();
  const corners = new Map<string, Map<string, Vector3>>();
  const keys: string[] = [];

  for (let i = 0; i < positions.count; i++) {
    const corner = key(new Vector3().fromBufferAttribute(positions, i));
    const normal = new Vector3().fromBufferAttribute(normals, i);
    keys.push(corner);
    if (!corners.has(corner)) corners.set(corner, new Map());
    corners.get(corner)!.set(key(normal), normal);
  }

  const outwards = new Map<string, Vector3>();
  for (const [corner, faces] of corners) {
    const all = [...faces.values()];
    const outward = all.reduce((sum, normal) => sum.add(normal), new Vector3()).normalize();
    // Sharp corners have to move further, within reason.
    const spread = all.reduce((sum, normal) => sum + normal.dot(outward), 0) / all.length;
    outwards.set(corner, outward.divideScalar(Math.max(0.5, spread)));
  }
  geometry.setAttribute(
    "outward",
    new Float32BufferAttribute(
      keys.flatMap((corner) => outwards.get(corner)!.toArray()),
      3,
    ),
  );
}

/** Small or thin parts, that an outline would turn into dark blobs. */
const WITHOUT_OUTLINE = /^(pole|face)/;

/** Draws a dark, slightly larger copy behind the parts of a model. */
export function addOutline(root: Object3D): void {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh && !WITHOUT_OUTLINE.test(object.name)) meshes.push(object);
  });
  for (const mesh of meshes) {
    addOutward(mesh.geometry);
    const outline = new Mesh(mesh.geometry, outlineMaterial);
    outline.name = "outline";
    mesh.add(outline);
  }
}
