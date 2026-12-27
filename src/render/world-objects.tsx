import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import { type Group, Mesh } from "three/webgpu";
import type { ObjectKind } from "../game/objects";
import { session } from "../game/session";
import { placeSprite } from "./place-sprite";
import { loadSprites, spriteGeometry } from "./sprites";

/** One sprite per variant. Must match the number of variants in the game rules. */
const looks = {
  smallTree: [
    "objects/trees/small-1",
    "objects/trees/small-2",
    "objects/trees/small-3",
    "objects/trees/dead",
  ],
  largeTree: ["objects/trees/large"],
  rock: ["objects/rocks/rock"],
  stump: ["objects/trees/stump"],
  bump: ["objects/snow/bump-small", "objects/snow/bump-large"],
  ramp: ["objects/jumps/rainbow-ramp"],
} as const satisfies Record<ObjectKind, readonly string[]>;

const loading = loadSprites(Object.values(looks).flat());

/** Beyond these distances objects are off screen, even the tallest ones. */
const UPHILL_LIMIT = -24;
const DOWNHILL_LIMIT = 22;

export function WorldObjects() {
  const sprites = use(loading);
  const group = useRef<Group>(null);

  // Meshes are reused from one frame to the next, whatever object they show.
  useFrame(() => {
    if (!group.current) return;
    const pool = group.current.children as Mesh[];
    let used = 0;

    for (const object of session.world.objects) {
      const dy = object.y - session.view.y;
      if (dy < UPHILL_LIMIT || dy > DOWNHILL_LIMIT) continue;

      let mesh = pool[used];
      if (!mesh) {
        mesh = new Mesh(spriteGeometry);
        group.current.add(mesh);
      }
      const variants = looks[object.kind];
      const sprite = sprites[variants[object.variant] ?? variants[0]];
      mesh.material = sprite.material;
      placeSprite(mesh, sprite, object.x - session.view.x, dy);
      if (mesh.visible) used++;
    }

    for (let i = used; i < pool.length; i++) pool[i]!.visible = false;
  });

  return <group ref={group} />;
}
