import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Mesh } from "three/webgpu";
import { config } from "../../game/config";
import { isBarking, type Npc, type NpcKind } from "../../game/npcs";
import { session } from "../../game/session";
import { loadNpcRig, type NpcRig } from "./npc-rig";
import { standModel } from "./place-model";
import { placeShadow, Shadow } from "./shadow";

/** A model that is ready for whoever comes next. */
interface Slot {
  kind: NpcKind;
  rig: NpcRig;
  npc: Npc | null;
}

const kinds: NpcKind[] = ["beginner", "snowboarder", "dog"];
const loading = Promise.all(
  kinds.flatMap((kind) =>
    Array.from({ length: config.npcs[kind].limit }, async (): Promise<Slot> => {
      return { kind, rig: await loadNpcRig(kind), npc: null };
    }),
  ),
);

const FLIP_HEIGHT = 2;

/** Height above the snow: snowboarders flip over what they hit. */
function liftOf({ kind, state, tumbleSeconds }: Npc): number {
  if (kind !== "snowboarder" || state !== "tumbling") return 0;
  const progress = Math.max(0, tumbleSeconds) / config.npcs.snowboarder.tumbleSeconds;
  return FLIP_HEIGHT * 4 * progress * (1 - progress);
}

/** The dog looks at the skier while barking, without breaking its neck. */
function headingOf(npc: Npc, barks: boolean): number {
  if (!barks) return npc.heading;
  const { skier } = session.run;
  const angle = Math.atan2(skier.x - npc.x, skier.y - npc.y);
  return Math.min(1.9, Math.max(-1.9, angle));
}

/** Gives a free model to those who have just arrived. */
function assign(slots: Slot[], npcs: readonly Npc[]): void {
  for (const slot of slots) if (slot.npc && !npcs.includes(slot.npc)) slot.npc = null;
  for (const npc of npcs) {
    if (slots.some((slot) => slot.npc === npc)) continue;
    const slot = slots.find(({ kind, npc: current }) => kind === npc.kind && !current);
    if (!slot) continue;
    slot.npc = npc;
    slot.rig.setLook(npc.look);
  }
}

/** The other people on the slope, and the dog. */
export function NpcModels() {
  const slots = use(loading);
  const shadows = useRef<(Mesh | null)[]>([]);

  useFrame((_, delta) => {
    const { view, run, stepProgress } = session;
    assign(slots, run.npcs);

    slots.forEach(({ npc, rig }, i) => {
      const shadow = shadows.current[i];
      rig.root.visible = npc !== null;
      if (shadow) shadow.visible = npc !== null;
      if (!npc || !shadow) return;

      const x = npc.previousX + (npc.x - npc.previousX) * stepProgress - view.skier.x;
      const y = npc.previousY + (npc.y - npc.previousY) * stepProgress - view.skier.y;
      const lift = liftOf(npc);
      const barks = isBarking(npc, run.skier);
      rig.update(
        { ...npc, heading: headingOf(npc, barks), isBarking: barks },
        run.yeti.age + npc.id,
        delta,
      );
      standModel(rig.root, x, y, lift);
      placeShadow(shadow, x, y, lift, npc.kind === "dog" ? 0.6 : 0.8);
    });
  });

  return slots.map(({ rig }, i) => (
    <group key={i}>
      <Shadow
        ref={(mesh) => {
          shadows.current[i] = mesh;
        }}
      />
      <primitive object={rig.root} />
    </group>
  ));
}
