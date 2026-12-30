import { Canvas } from "@react-three/fiber";
import { config } from "../game/config";
import { Lights } from "./lights";
import { SkierModel } from "./models/skier-model";
import { Mountain } from "./mountain";
import { NpcSprites } from "./npc-sprites";
import { CAMERA_POSITION } from "./projection";
import { createRenderer } from "./renderer";
import { Scenery } from "./scenery";
import { Simulation } from "./simulation";
import { SkiTracks } from "./ski-tracks";
import { SkierSprite, usesSkierModel } from "./skier-sprite";
import { hasStats, Stats } from "./stats";
import { YetiSprite } from "./yeti-sprite";
import { WorldObjects } from "./world-objects";

const camera = { position: CAMERA_POSITION, fov: config.framing.cameraFovDegrees };

export function GameCanvas() {
  return (
    <Canvas flat gl={createRenderer} camera={camera}>
      <Lights />
      <Simulation />
      <Scenery />
      <Mountain />
      <SkiTracks />
      <WorldObjects />
      <NpcSprites />
      <SkierSprite />
      {usesSkierModel && <SkierModel />}
      <YetiSprite />
      {hasStats && <Stats />}
    </Canvas>
  );
}
