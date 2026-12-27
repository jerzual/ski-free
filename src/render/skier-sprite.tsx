import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import { type Mesh, MeshBasicNodeMaterial } from "three/webgpu";
import { session } from "../game/session";
import { palette } from "./palette";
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
    mesh.current.scale.set(heading < 0 ? -sprite.width : sprite.width, sprite.height, 1);
  });

  return (
    <>
      <mesh
        material={shadowMaterial}
        position-y={0.03}
        rotation-x={-Math.PI / 2}
        scale={[0.8, 0.4, 1]}
      >
        <circleGeometry args={[1, 24]} />
      </mesh>
      <mesh ref={mesh} geometry={spriteGeometry} material={sprites[skierFrames[0]].material} />
    </>
  );
}
