import { useFrame } from "@react-three/fiber";
import { use } from "react";
import { type ObjectKind, objectRules } from "../game/objects";
import { session } from "../game/session";
import { loadInstances } from "./models/instances";

/** One model per variant. Must match the number of variants in the game rules. */
const looks: Record<Exclude<ObjectKind, "gate">, readonly string[]> = {
  smallTree: ["tree-small-1", "tree-small-2", "tree-small-3", "tree-dead"],
  largeTree: ["tree-large-1", "tree-large-2"],
  rock: ["rock-1", "rock-2"],
  stump: ["stump"],
  bump: ["bump-1", "bump-2"],
  ramp: ["ramp"],
};

/** A gate is made of two signs, pointing at the way through. */
const gateSigns = [
  { name: "gate-left", offset: -objectRules.gate.halfWidth },
  { name: "gate-right", offset: objectRules.gate.halfWidth },
];

const loading = loadInstances([
  ...Object.values(looks).flat(),
  ...gateSigns.map(({ name }) => name),
]);

/** Beyond these distances objects are off screen, even the tallest ones. */
const UPHILL_LIMIT = -24;
const DOWNHILL_LIMIT = 22;

/** In radians, for the models cut to fit the slope. */
const MAX_TURN = 0.25;

/** The place decides on the angle, so that models don't all look the same. */
function angleAt(kind: ObjectKind, x: number): number {
  if (kind === "smallTree" || kind === "largeTree") return x * 7;
  // The way a ramp points matters.
  return kind === "ramp" ? 0 : Math.sin(x * 7) * MAX_TURN;
}

export function WorldObjects() {
  const instances = use(loading);

  useFrame(() => {
    for (const { clear } of Object.values(instances)) clear();

    const { skier } = session.view;
    for (const { kind, variant, x, y } of session.run.world.objects) {
      const dx = x - skier.x;
      const dy = y - skier.y;
      if (dy < UPHILL_LIMIT || dy > DOWNHILL_LIMIT) continue;

      if (kind === "gate") {
        for (const { name, offset } of gateSigns) instances[name]!.add(dx + offset, dy, 0);
      } else {
        instances[looks[kind][variant]!]!.add(dx, dy, angleAt(kind, x));
      }
    }
  });

  return Object.entries(instances).map(([name, { root }]) => (
    <primitive key={name} object={root} />
  ));
}
