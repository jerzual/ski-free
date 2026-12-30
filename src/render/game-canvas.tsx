import { Canvas } from "@react-three/fiber";
import { config } from "../game/config";
import { Mountain } from "./mountain";
import { NpcSprites } from "./npc-sprites";
import { palette } from "./palette";
import { CAMERA_POSITION } from "./projection";
import { createRenderer } from "./renderer";
import { Scenery } from "./scenery";
import { Simulation } from "./simulation";
import { SkiTracks } from "./ski-tracks";
import { SkierSprite } from "./skier-sprite";
import { hasStats, Stats } from "./stats";
import { YetiSprite } from "./yeti-sprite";
import { WorldObjects } from "./world-objects";

const camera = { position: CAMERA_POSITION, fov: config.framing.cameraFovDegrees };

export function GameCanvas() {
  return (
    <Canvas flat gl={createRenderer} camera={camera}>
      <hemisphereLight args={[palette.skyLight, palette.groundLight, 1.2]} />
      {/* From the left, so that the right flank falls into shade and shows the volume. */}
      <directionalLight position={[-6, 4.5, 6.6]} intensity={2} />
      <Simulation />
      <Scenery />
      <Mountain />
      <SkiTracks />
      <WorldObjects />
      <NpcSprites />
      <SkierSprite />
      <YetiSprite />
      {hasStats && <Stats />}
    </Canvas>
  );
}
