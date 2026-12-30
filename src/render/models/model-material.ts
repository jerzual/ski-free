import {
  BackSide,
  BufferGeometry,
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

export const outlineMaterial = new MeshBasicNodeMaterial({
  color: palette.outline,
  side: BackSide,
});

/**
 * A slightly larger copy of a shape, to draw behind it. Faces have hard edges, so moving them along
 * their own normals would tear the outline apart at the corners: each corner moves as a whole.
 */
export function createOutline(geometry: BufferGeometry): BufferGeometry {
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

  const corner = new Vector3();
  const grown = keys.flatMap((name, i) =>
    corner
      .fromBufferAttribute(positions, i)
      .addScaledVector(outwards.get(name)!, OUTLINE_WIDTH)
      .toArray(),
  );
  const outline = new BufferGeometry();
  outline.setAttribute("position", new Float32BufferAttribute(grown, 3));
  return outline;
}

/** Characters are outlined, and so is what can be scored with, to be spotted early. */
export const isOutlined = (model: string) =>
  /^(skier|yeti|hat|beginner|snowboarder|dog|gate|ramp)/.test(model);

/** Small or thin parts, that an outline would turn into dark blobs. */
const WITHOUT_OUTLINE = /^(pole|face)/;

/** Draws a dark, slightly larger copy behind the parts of a model. */
export function addOutline(root: Object3D): void {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh && !WITHOUT_OUTLINE.test(object.name)) meshes.push(object);
  });
  for (const mesh of meshes) {
    const outline = new Mesh(createOutline(mesh.geometry), outlineMaterial);
    outline.name = "outline";
    mesh.add(outline);
  }
}
