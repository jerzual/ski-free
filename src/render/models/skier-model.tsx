import { useFrame } from "@react-three/fiber";
import { use } from "react";
import { session } from "../../game/session";
import { loadModel } from "./load-model";
import { placeModel } from "./place-model";
import { createSkierRig } from "./skier-rig";

const loading = loadModel("skier").then(createSkierRig);

/** Rough model, to test the approach. Add `?skier=3d` to the URL to use it. */
export function SkierModel() {
  const rig = use(loading);

  useFrame((_, delta) => {
    const { skier, yeti } = session.run;
    rig.update(skier, delta);
    placeModel(rig.root, 0, 0, session.view.skier.z);
    const isBlinking = Math.floor(skier.invulnerableSeconds * 16) % 2 === 1;
    rig.root.visible = yeti.state !== "eating" && !isBlinking;
  });

  return <primitive object={rig.root} />;
}
