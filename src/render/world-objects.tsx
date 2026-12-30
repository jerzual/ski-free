import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import { type Group, Mesh } from "three/webgpu";
import { type ObjectKind, objectRules } from "../game/objects";
import { session } from "../game/session";
import { loadInstances } from "./models/instances";
import { placeSprite } from "./place-sprite";
import { loadSprites, type Sprite, spriteGeometry } from "./sprites";

/** One look per variant. Must match the number of variants in the game rules. */
const looks: Record<Exclude<ObjectKind, "gate">, readonly string[]> = {
  smallTree: [
    "model/tree-small-1",
    "model/tree-small-2",
    "model/tree-small-3",
    "objects/trees/dead",
  ],
  largeTree: ["objects/trees/large"],
  rock: ["objects/rocks/rock"],
  stump: ["objects/trees/stump"],
  bump: ["objects/snow/bump-small", "objects/snow/bump-large"],
  ramp: ["objects/jumps/rainbow-ramp"],
};

/** A gate is made of two signs, pointing at the way through. */
const gateSigns = [
  { name: "objects/signs/arrow-right", offset: -objectRules.gate.halfWidth },
  { name: "objects/signs/arrow-left", offset: objectRules.gate.halfWidth },
];

const isModel = (look: string) => look.startsWith("model/");
const names = [...new Set(Object.values(looks).flat())];
const loading = Promise.all([
  loadSprites([...names.filter((name) => !isModel(name)), ...gateSigns.map(({ name }) => name)]),
  loadInstances(names.filter(isModel).map((name) => name.slice("model/".length))),
]);

/** Beyond these distances objects are off screen, even the tallest ones. */
const UPHILL_LIMIT = -24;
const DOWNHILL_LIMIT = 22;

export function WorldObjects() {
  const [sprites, instances] = use(loading);
  const group = useRef<Group>(null);

  // Meshes are reused from one frame to the next, whatever object they show.
  useFrame(() => {
    if (!group.current) return;
    const { children } = group.current;
    const pool = children as Mesh[];
    let used = 0;
    for (const { clear } of Object.values(instances)) clear();

    const draw = (sprite: Sprite, dx: number, dy: number) => {
      let mesh = pool[used];
      if (!mesh) {
        mesh = new Mesh(spriteGeometry);
        group.current?.add(mesh);
      }
      mesh.material = sprite.material;
      placeSprite(mesh, sprite, dx, dy);
      if (mesh.visible) used++;
    };

    const { skier } = session.view;
    for (const { kind, variant, x, y } of session.run.world.objects) {
      const dx = x - skier.x;
      const dy = y - skier.y;
      if (dy < UPHILL_LIMIT || dy > DOWNHILL_LIMIT) continue;

      if (kind === "gate") {
        for (const { name, offset } of gateSigns) draw(sprites[name]!, dx + offset, dy);
        continue;
      }
      const look = looks[kind][variant]!;
      // The place decides on the angle, so that trees don't all look the same.
      if (isModel(look)) instances[look.slice("model/".length)]!.add(dx, dy, x * 7);
      else draw(sprites[look]!, dx, dy);
    }

    for (let i = used; i < pool.length; i++) pool[i]!.visible = false;
  });

  return (
    <>
      <group ref={group} />
      {Object.entries(instances).map(([name, { mesh }]) => (
        <primitive key={name} object={mesh} />
      ))}
    </>
  );
}
