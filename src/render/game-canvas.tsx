import { Canvas } from "@react-three/fiber";
import { config } from "../game/config";
import { Lights } from "./lights";
import { NpcModels } from "./models/npc-models";
import { SkierModel } from "./models/skier-model";
import { YetiModel } from "./models/yeti-model";
import { Mountain } from "./mountain";
import { CAMERA_POSITION } from "./projection";
import { createRenderer } from "./renderer";
import { Scenery } from "./scenery";
import { Simulation } from "./simulation";
import { SkiTracks } from "./ski-tracks";
import { hasStats, Stats } from "./stats";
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
      <NpcModels />
      <SkierModel />
      <YetiModel />
      {hasStats && <Stats />}
    </Canvas>
  );
}
