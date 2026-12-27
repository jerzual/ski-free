import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Group } from "three/webgpu";
import { createRng } from "../game/rng";
import { session } from "../game/session";
import { edgeScale, project } from "./projection";
import { loadSprites, spriteGeometry } from "./sprites";

const names = ["objects/trees/small-1", "objects/trees/small-2", "objects/trees/large"] as const;
const loading = loadSprites(names);

/** The trees repeat every `SIZE` units, which is more than what is visible at once. */
const SIZE = 72;
const DOWNHILL_LIMIT = 18;

const rng = createRng("preview");
const trees = Array.from({ length: 45 }, () => ({
  name: rng.pick(names),
  x: rng.range(0, SIZE),
  y: rng.range(4, SIZE - 4),
}));

const modulo = (value: number) => ((value % SIZE) + SIZE) % SIZE;

/**
 * Trees without collisions, to judge speed and visibility.
 * Replaced by the generated world in milestone 2.
 */
export function PreviewTrees() {
  const sprites = use(loading);
  const group = useRef<Group>(null);

  useFrame(() => {
    const point = { x: 0, y: 0, z: 0, tilt: 0 };
    group.current?.children.forEach((mesh, i) => {
      const tree = trees[i]!;
      const dx = modulo(tree.x - session.view.x + SIZE / 2) - SIZE / 2;
      const dy = DOWNHILL_LIMIT - modulo(DOWNHILL_LIMIT - tree.y + session.view.y);
      const { x, y, z } = project(dx, dy, point);
      const scale = edgeScale(dx);
      mesh.visible = scale > 0;
      mesh.position.set(x, y, z);
      mesh.scale.set(sprites[tree.name].width * scale, sprites[tree.name].height * scale, 1);
    });
  });

  return (
    <group ref={group}>
      {trees.map((tree, i) => (
        <mesh key={i} geometry={spriteGeometry} material={sprites[tree.name].material} />
      ))}
    </group>
  );
}
