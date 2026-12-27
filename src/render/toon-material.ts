import {
  type ColorRepresentation,
  DataTexture,
  MeshToonNodeMaterial,
  NearestFilter,
  RedFormat,
} from "three/webgpu";

/** Light levels of the cel shading, from shadow to full light. */
const steps = new Uint8Array([90, 170, 255]);

const gradientMap = new DataTexture(steps, steps.length, 1, RedFormat);
gradientMap.minFilter = NearestFilter;
gradientMap.magFilter = NearestFilter;
gradientMap.needsUpdate = true;

export function createToonMaterial(color: ColorRepresentation) {
  return new MeshToonNodeMaterial({ color, gradientMap });
}
