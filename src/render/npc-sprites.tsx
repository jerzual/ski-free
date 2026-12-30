import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Mesh } from "three/webgpu";
import { config } from "../game/config";
import { isBarking, type Npc } from "../game/npcs";
import { session } from "../game/session";
import { placeSprite } from "./place-sprite";
import { loadSprites, spriteGeometry } from "./sprites";

const loading = loadSprites([
  "characters/beginner/ski-1",
  "characters/beginner/ski-2",
  "characters/beginner/crash",
  "characters/snowboarder/ride-1",
  "characters/snowboarder/ride-2",
  "characters/snowboarder/ride-3",
  "characters/snowboarder/ride-4",
  "characters/snowboarder/flip",
  "characters/dog/walk-1",
  "characters/dog/walk-2",
  "characters/dog/bark-1",
  "characters/dog/bark-2",
]);

const { beginner, snowboarder, dog } = config.npcs;
const MAX_NPCS = beginner.limit + snowboarder.limit + dog.limit;
const SHARP_TURN = (20 * Math.PI) / 180;
const FLIP_HEIGHT = 2;

function npcFrame(npc: Npc, seconds: number) {
  const { kind, state, heading, y } = npc;
  if (kind === "dog") {
    const frame = Math.floor(seconds * 5) % 2 ? 1 : 2;
    const action = isBarking(npc, session.run.skier) ? "bark" : "walk";
    return `characters/dog/${action}-${frame}` as const;
  }
  if (kind === "beginner") {
    if (state === "tumbling") return "characters/beginner/crash";
    // Waves the poles while moving.
    return Math.floor(y) % 2 ? "characters/beginner/ski-1" : "characters/beginner/ski-2";
  }
  if (state === "tumbling") return "characters/snowboarder/flip";
  const isSharp = Math.abs(heading) > SHARP_TURN;
  if (heading > 0) return `characters/snowboarder/ride-${isSharp ? 3 : 1}` as const;
  return `characters/snowboarder/ride-${isSharp ? 4 : 2}` as const;
}

/** Height above the snow: snowboarders flip over what they hit. */
function npcLift({ kind, state, tumbleSeconds }: Npc): number {
  if (kind !== "snowboarder" || state !== "tumbling") return 0;
  const progress = Math.max(0, tumbleSeconds) / snowboarder.tumbleSeconds;
  return FLIP_HEIGHT * 4 * progress * (1 - progress);
}

export function NpcSprites() {
  const sprites = use(loading);
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const { view, run, stepProgress } = session;
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const npc = run.npcs[i];
      mesh.visible = false;
      if (!npc) return;
      const x = npc.previousX + (npc.x - npc.previousX) * stepProgress;
      const y = npc.previousY + (npc.y - npc.previousY) * stepProgress;
      const sprite = sprites[npcFrame(npc, run.yeti.age)];
      mesh.material = sprite.material;
      // Snowboarders have a sprite for each side, and text can't be mirrored.
      const canMirror = npc.kind === "beginner" || !isBarking(npc, run.skier);
      const isMirrored = npc.kind !== "snowboarder" && canMirror && npc.heading < 0;
      placeSprite(mesh, sprite, x - view.skier.x, y - view.skier.y, npcLift(npc), isMirrored);
    });
  });

  return Array.from({ length: MAX_NPCS }, (_, i) => (
    <mesh
      key={i}
      ref={(mesh) => {
        meshes.current[i] = mesh;
      }}
      geometry={spriteGeometry}
      material={sprites["characters/beginner/ski-1"].material}
      visible={false}
    />
  ));
}
