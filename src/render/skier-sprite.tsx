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

export function SkierSprite() {
  const sprites = use(loading);
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    const { heading } = session.skier;
    const sprite = sprites[skierFrame(heading)];
    mesh.current.material = sprite.material;
    placeSprite(mesh.current, sprite, 0, 0, heading < 0);
  });

  return (
    <>
      <mesh
        material={shadowMaterial}
        position={[0, Math.cos(SLOPE) * 0.05, Math.sin(SLOPE) * 0.05]}
        rotation-x={SLOPE - Math.PI / 2}
        scale={[0.8, 0.4, 1]}
      >
        <circleGeometry args={[1, 24]} />
      </mesh>
      <mesh ref={mesh} geometry={spriteGeometry} material={sprites[skierFrames[0]].material} />
    </>
  );
}
