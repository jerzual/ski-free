import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Mesh } from "three/webgpu";
import { session } from "../../game/session";
import { loadModel } from "./load-model";
import { placeHat } from "./meal";
import { addOutline } from "./model-material";
import { placeModel } from "./place-model";
import { placeShadow, Shadow } from "./shadow";
import { createYetiRig } from "./yeti-rig";

const loading = Promise.all([
  loadModel("yeti").then(createYetiRig),
  loadModel("hat").then(({ root }) => {
    addOutline(root);
    return root;
  }),
]);

/** Higher closes the last steps to the skier faster. */
const APPROACH_RATE = 14;

export function YetiModel() {
  const [rig, hat] = use(loading);
  const shadow = useRef<Mesh>(null);
  const place = useRef({ x: 0, y: 0 });

  useFrame((_, delta) => {
    const { yeti } = session.run;
    const isEating = yeti.state === "eating";
    placeHat(hat, isEating ? yeti.seconds : 0);

    rig.root.visible = yeti.state !== "away";
    if (shadow.current) shadow.current.visible = rig.root.visible;
    if (!rig.root.visible) return;

    const { view } = session;
    const dx = view.yeti.x - view.skier.x;
    const dy = view.yeti.y - view.skier.y;
    // The game puts the yeti on the skier when it catches them: it takes a moment to get there.
    const progress = isEating ? 1 - Math.exp(-APPROACH_RATE * delta) : 1;
    place.current.x += (dx - place.current.x) * progress;
    place.current.y += (dy - place.current.y) * progress;
    const { x, y } = place.current;

    rig.update(yeti, isEating ? 0 : Math.atan2(-dx, Math.max(3, -dy)) * 0.8, delta);
    placeModel(rig.root, x, y);
    if (shadow.current) placeShadow(shadow.current, x, y, 0, 1.1);
  });

  return (
    <>
      <Shadow ref={shadow} />
      <primitive object={rig.root} />
      <primitive object={hat} />
    </>
  );
}
