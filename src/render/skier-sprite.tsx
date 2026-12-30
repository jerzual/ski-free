import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import { type Mesh, MeshBasicNodeMaterial } from "three/webgpu";
import { session } from "../game/session";
import { palette } from "./palette";
import { placeSprite } from "./place-sprite";
import { SLOPE } from "./projection";
import { skierFrame, skierFrames } from "./skier-frame";
import { loadSprites, spriteGeometry } from "./sprites";

const loading = loadSprites(skierFrames);

const shadowMaterial = new MeshBasicNodeMaterial({
  color: palette.shadow,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

const BLINKS_PER_SECOND = 8;

/** Temporary: compares the sprite with the rough 3D model. */
export const usesSkierModel = new URLSearchParams(window.location.search).get("skier") === "3d";

export function SkierSprite() {
  const sprites = use(loading);
  const mesh = useRef<Mesh>(null);
  const shadow = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current || !shadow.current) return;
    const { skier, yeti } = session.run;
    const { z } = session.view.skier;
    const frame = skierFrame(skier);
    const sprite = sprites[frame];
    // The crash sprite contains text, which can't be mirrored.
    const mirrored = skier.heading < 0 && frame !== "characters/skier/crash-ouch";
    mesh.current.material = sprite.material;
    placeSprite(mesh.current, sprite, 0, 0, z, mirrored);

    const blink = Math.floor(skier.invulnerableSeconds * BLINKS_PER_SECOND * 2) % 2;
    // The eating sprites of the yeti show the skier too.
    if (blink === 1 || yeti.state === "eating" || usesSkierModel) mesh.current.visible = false;

    const size = 1 / (1 + z * 0.25);
    shadow.current.scale.set(0.8 * size, 0.4 * size, 1);
  });

  return (
    <>
      <mesh
        ref={shadow}
        material={shadowMaterial}
        position={[0, Math.cos(SLOPE) * 0.05, Math.sin(SLOPE) * 0.05]}
        rotation-x={SLOPE - Math.PI / 2}
      >
        <circleGeometry args={[1, 24]} />
      </mesh>
      <mesh ref={mesh} geometry={spriteGeometry} material={sprites[skierFrames[0]!].material} />
    </>
  );
}
