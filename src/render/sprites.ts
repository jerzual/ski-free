import { saturation, texture, vec4 } from "three/tsl";
import {
  DataTexture,
  DoubleSide,
  MeshBasicNodeMaterial,
  NearestFilter,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three/webgpu";
import { config } from "../game/config";
import { palette } from "./palette";

export interface Sprite {
  material: MeshBasicNodeMaterial;
  /** Size in world units. */
  width: number;
  height: number;
}

/** The sprites are not in the repository: this is empty on a fresh clone. */
const files = import.meta.glob<string>(
  [
    "/assets/sprites/characters/{skier,yeti,beginner,snowboarder,dog}/*.png",
    "/assets/sprites/objects/{trees,rocks,snow,jumps}/*.png",
    "/assets/sprites/objects/signs/arrow-*.png",
  ],
  { eager: true, query: "?url", import: "default" },
);

/** A unit quad standing on its bottom edge. */
export const spriteGeometry = new PlaneGeometry(1, 1).translate(0, 0.5, 0);

/** Sizes in pixels, for objects that would play differently as a tall block. */
const placeholderSizes: Record<string, [number, number]> = {
  "objects/trees/large": [32, 64],
  "objects/trees/stump": [16, 11],
  "objects/rocks/rock": [23, 11],
  "objects/snow/bump-small": [16, 4],
  "objects/snow/bump-large": [24, 8],
  "objects/jumps/rainbow-ramp": [32, 8],
  "objects/signs/arrow-left": [6, 24],
  "objects/signs/arrow-right": [6, 24],
};

/** A plain framed block, with a colour that depends on the name. */
function createPlaceholder(name: string): Texture {
  const [width, height] = placeholderSizes[name] ?? [22, 28];
  const hue = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0) * 37, 0);
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isFrame = x < 1 || y < 1 || x >= width - 1 || y >= height - 1;
      const rgb = isFrame ? [30, 30, 40] : [80 + (hue % 150), 80 + ((hue >> 2) % 150), 150];
      pixels.set([...rgb, 255], (y * width + x) * 4);
    }
  }
  const texture = new DataTexture(pixels, width, height);
  texture.needsUpdate = true;
  return texture;
}

/** Sprites that are only there to be avoided, or to look nice. */
const SCENERY = /^objects\/(trees|rocks|snow)\//;

async function loadSprite(name: string): Promise<Sprite> {
  const url = files[`/assets/sprites/${name}.png`];
  const map = url ? await new TextureLoader().loadAsync(url) : createPlaceholder(name);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = NearestFilter;
  map.minFilter = NearestFilter;
  map.generateMipmaps = false;

  const { width, height } = map.image as { width: number; height: number };
  // Double-sided, because mirrored sprites are seen from behind.
  const material = new MeshBasicNodeMaterial({ map, alphaTest: 0.5, side: DoubleSide });
  if (SCENERY.test(name)) {
    const texel = texture(map);
    material.colorNode = vec4(saturation(texel.rgb, palette.scenerySaturation), texel.a);
  }
  return {
    material,
    width: width / config.world.pixelsPerUnit,
    height: height / config.world.pixelsPerUnit,
  };
}

/** Loads sprites by path, without extension: `characters/skier/ski-down`. */
export async function loadSprites<Name extends string>(
  names: readonly Name[],
): Promise<Record<Name, Sprite>> {
  const entries = await Promise.all(
    names.map(async (name) => [name, await loadSprite(name)] as const),
  );
  return Object.fromEntries(entries) as Record<Name, Sprite>;
}
