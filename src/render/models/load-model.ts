import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  type BufferGeometry,
  Color,
  type ColorRepresentation,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from "three/webgpu";
import { modelMaterial } from "./model-material";

/** Exported from `art/models.blend` with `pnpm models`. */
const files = import.meta.glob<string>("/assets/models/*.glb", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Every model, by its name in Blender. */
export const modelNames = Object.keys(files).map((path) => path.replace(/^.*\/|\.glb$/g, ""));

export interface Model {
  root: Object3D;
  /** The moving parts, by their name in Blender. */
  parts: Record<string, Object3D>;
}

/** Turns the colour of the material into vertex colours, so that any model needs one draw only. */
function bakeColour({ geometry, material }: Mesh): BufferGeometry {
  const baked = geometry.toNonIndexed();
  const { r, g, b } = (material as MeshStandardMaterial).color;
  const { count } = baked.getAttribute("position");
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  baked.setAttribute("color", new Float32BufferAttribute(colours, 3));
  return baked;
}

/** Name of the material whose colour can be changed. */
const MAIN_MATERIAL = "main";

function mergePieces(pieces: Mesh[]): Mesh {
  const baked = pieces.map(bakeColour);
  const mesh = new Mesh(mergeGeometries(baked), modelMaterial);
  // Remembers which corners have the main colour.
  const mainRanges: [start: number, end: number][] = [];
  let start = 0;
  baked.forEach((geometry, i) => {
    const end = start + geometry.getAttribute("position").count;
    if ((pieces[i]!.material as MeshStandardMaterial).name === MAIN_MATERIAL) {
      mainRanges.push([start, end]);
    }
    start = end;
  });
  mesh.userData.mainRanges = mainRanges;
  return mesh;
}

/** Changes the main colour of a model. */
export function setMainColour({ parts }: Model, colour: ColorRepresentation): void {
  const { r, g, b } = new Color(colour);
  for (const part of Object.values(parts)) {
    if (!(part instanceof Mesh)) continue;
    const colours = part.geometry.getAttribute("color");
    for (const [start, end] of part.userData.mainRanges) {
      for (let i = start; i < end; i++) colours.setXYZ(i, r, g, b);
      colours.needsUpdate = true;
    }
  }
}

/** Rebuilds a Blender object and its children, with one mesh per object. */
function convert(gltf: GLTF, model: string, source: Object3D, parts: Model["parts"]): Object3D {
  // An object with several materials is loaded as one mesh per material, next to its children.
  const isPiece = (child: Object3D) => gltf.parser.associations.get(child)?.nodes === undefined;
  const pieces = source instanceof Mesh ? [source] : source.children.filter(isPiece);
  const part = pieces.length > 0 ? mergePieces(pieces as Mesh[]) : new Group();
  // Names are unique in Blender: `yeti-head` is the `head` of the yeti.
  part.name = source.name.replace(new RegExp(`^${model}-`), "");
  part.position.copy(source.position);
  parts[part.name] = part;

  for (const child of source.children) {
    if (!pieces.includes(child as Mesh)) part.add(convert(gltf, model, child, parts));
  }
  return part;
}

/** Loads a model by its name in Blender. */
export async function loadModel(name: string): Promise<Model> {
  const url = files[`/assets/models/${name}.glb`];
  if (!url) throw new Error(`No model named ${name}`);
  const gltf = await new GLTFLoader().loadAsync(url);
  const parts: Model["parts"] = {};
  return { root: convert(gltf, name, gltf.scene.children[0]!, parts), parts };
}

/** Loads a model made of a single object. */
export async function loadGeometry(name: string): Promise<BufferGeometry> {
  const { root } = await loadModel(name);
  if (!(root instanceof Mesh)) throw new Error(`${name} has several parts`);
  return root.geometry;
}
