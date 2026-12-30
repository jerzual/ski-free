import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import { type Mesh, MeshBasicNodeMaterial } from "three/webgpu";
import { session } from "../../game/session";
import { palette } from "../palette";
import { SLOPE } from "../projection";
import { loadModel } from "./load-model";
import { placeModel } from "./place-model";
import { createSkierRig } from "./skier-rig";

const loading = loadModel("skier").then(createSkierRig);

const shadowMaterial = new MeshBasicNodeMaterial({
  color: palette.shadow,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

const BLINKS_PER_SECOND = 8;

/** The player's skier, always in the centre, and its shadow on the snow. */
export function SkierModel() {
  const rig = use(loading);
  const shadow = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const { skier, yeti } = session.run;
    const { z } = session.view.skier;
    rig.update(skier, delta);
    placeModel(rig.root, 0, 0, z);
    const isBlinking = Math.floor(skier.invulnerableSeconds * BLINKS_PER_SECOND * 2) % 2 === 1;
    // The eating sprites of the yeti show the skier too.
    rig.root.visible = yeti.state !== "eating" && !isBlinking;

    const size = 1 / (1 + z * 0.25);
    shadow.current?.scale.set(0.8 * size, 0.4 * size, 1);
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
      <primitive object={rig.root} />
    </>
  );
}
