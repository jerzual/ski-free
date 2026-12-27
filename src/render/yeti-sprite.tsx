import { useFrame } from "@react-three/fiber";
import { use, useRef } from "react";
import type { Mesh } from "three/webgpu";
import { config } from "../game/config";
import { session } from "../game/session";
import type { Yeti } from "../game/yeti";
import { placeSprite } from "./place-sprite";
import { loadSprites, spriteGeometry } from "./sprites";

const run = ["characters/yeti/run-1", "characters/yeti/run-2"] as const;
const cheer = ["characters/yeti/cheer-1", "characters/yeti/cheer-2"] as const;
const eat = [
  "characters/yeti/eat-1",
  "characters/yeti/eat-2",
  "characters/yeti/eat-3",
  "characters/yeti/eat-4",
  "characters/yeti/eat-5",
  "characters/yeti/eat-6",
] as const;

const loading = loadSprites([...run, ...cheer, ...eat]);

function yetiFrame({ state, seconds }: Yeti) {
  if (state === "eating") {
    const frame = Math.floor((seconds / config.yeti.eatSeconds) * eat.length);
    return eat[Math.min(frame, eat.length - 1)]!;
  }
  const [frames, perSecond] = state === "leaving" ? [cheer, 4] : [run, 7];
  return frames[Math.floor(seconds * perSecond) % 2]!;
}

export function YetiSprite() {
  const sprites = use(loading);
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    const { yeti } = session.run;
    if (yeti.state === "away") {
      mesh.current.visible = false;
      return;
    }
    const { view } = session;
    const sprite = sprites[yetiFrame(yeti)];
    mesh.current.material = sprite.material;
    placeSprite(mesh.current, sprite, view.yeti.x - view.skier.x, view.yeti.y - view.skier.y);
  });

  return (
    <mesh
      ref={mesh}
      geometry={spriteGeometry}
      material={sprites[run[0]].material}
      visible={false}
    />
  );
}
