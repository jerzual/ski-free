import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Mesh } from "three/webgpu";
import { session } from "../../game/session";
import { loadModel } from "./load-model";
import { holdSkier } from "./meal";
import { placeModel } from "./place-model";
import { placeShadow, Shadow } from "./shadow";
import { createSkierRig } from "./skier-rig";
import { heldAt } from "./yeti-pose";

const loading = loadModel("skier").then(createSkierRig);

const BLINKS_PER_SECOND = 8;

/** The player's skier, always in the centre, and its shadow on the snow. */
export function SkierModel() {
  const rig = use(loading);
  const shadow = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const { skier, yeti } = session.run;
    const { z } = session.view.skier;
    const isEaten = yeti.state === "eating";
    rig.update(isEaten ? { ...skier, heading: 0, eatenSeconds: yeti.seconds } : skier, delta);
    placeModel(rig.root, 0, 0, z);
    if (isEaten) holdSkier(rig.root, heldAt(yeti.seconds));
    else if (Math.floor(skier.invulnerableSeconds * BLINKS_PER_SECOND * 2) % 2 === 1) {
      rig.root.visible = false;
    }

    if (!shadow.current) return;
    placeShadow(shadow.current, 0, 0, z, 0.8);
    // The yeti has its own.
    shadow.current.visible = !isEaten;
  });

  return (
    <>
      <Shadow ref={shadow} />
      <primitive object={rig.root} />
    </>
  );
}
