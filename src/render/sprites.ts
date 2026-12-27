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
import { CAMERA_ELEVATION } from "./projection";

export interface Sprite {
  material: MeshBasicNodeMaterial;
  /** Size in world units. */
  width: number;
  height: number;
}

/** The sprites are not in the repository: this is empty on a fresh clone. */
const files = import.meta.glob<string>(
  ["/assets/sprites/characters/skier/*.png", "/assets/sprites/objects/trees/*.png"],
  { eager: true, query: "?url", import: "default" },
);

/** A unit quad standing on its bottom edge, tilted to face the camera without distortion. */
export const spriteGeometry = new PlaneGeometry(1, 1)
  .translate(0, 0.5, 0)
  .rotateX(-CAMERA_ELEVATION);

/** A plain framed block, with a colour that depends on the name. */
function createPlaceholder(name: string): Texture {
  const [width, height] = [16, 28];
  const hue = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0) * 37, 0);
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isFrame = x < 2 || y < 2 || x >= width - 2 || y >= height - 2;
      const rgb = isFrame ? [30, 30, 40] : [80 + (hue % 150), 80 + ((hue >> 2) % 150), 150];
      pixels.set([...rgb, 255], (y * width + x) * 4);
    }
  }
  const texture = new DataTexture(pixels, width, height);
  texture.needsUpdate = true;
  return texture;
}

async function loadSprite(name: string): Promise<Sprite> {
  const url = files[`/assets/sprites/${name}.png`];
  const map = url ? await new TextureLoader().loadAsync(url) : createPlaceholder(name);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = NearestFilter;
  map.minFilter = NearestFilter;
  map.generateMipmaps = false;

  const { width, height } = map.image as { width: number; height: number };
  return {
    // Double-sided, because mirrored sprites are seen from behind.
    material: new MeshBasicNodeMaterial({ map, alphaTest: 0.5, side: DoubleSide }),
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
