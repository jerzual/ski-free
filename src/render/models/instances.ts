import { DynamicDrawUsage, InstancedMesh, Object3D } from "three/webgpu";
import { project } from "../projection";
import { loadGeometry } from "./load-model";
import { modelMaterial } from "./model-material";
import { placeModel } from "./place-model";

/** More than the number of objects of one kind around the skier. */
const CAPACITY = 160;

const placeholder = new Object3D();
const point = { x: 0, y: 0, z: 0, turn: 0 };

/** Draws all the copies of a model at once. They are cleared and added again in every frame. */
async function createInstances(name: string) {
  const mesh = new InstancedMesh(await loadGeometry(name), modelMaterial, CAPACITY);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  // Copies are all around, so there is nothing to gain from checking whether it is on screen.
  mesh.frustumCulled = false;
  mesh.count = 0;

  return {
    mesh,
    clear() {
      mesh.count = 0;
    },
    /** Stands a copy on the slope. `angle` turns it around itself. */
    add(dx: number, dy: number, angle: number) {
      placeModel(placeholder, dx, dy);
      if (!placeholder.visible || mesh.count === CAPACITY) return;
      placeholder.rotation.y = project(dx, dy, point).turn + angle;
      placeholder.updateMatrix();
      mesh.setMatrixAt(mesh.count++, placeholder.matrix);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export type Instances = Awaited<ReturnType<typeof createInstances>>;

export async function loadInstances(names: string[]): Promise<Record<string, Instances>> {
  return Object.fromEntries(
    await Promise.all(names.map(async (name) => [name, await createInstances(name)] as const)),
  );
}
