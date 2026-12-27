import { Canvas } from "@react-three/fiber";
import { config } from "../game/config";
import { Drum } from "./drum";
import { palette } from "./palette";
import { PreviewTrees } from "./preview-trees";
import { CAMERA_POSITION } from "./projection";
import { createRenderer } from "./renderer";
import { Simulation } from "./simulation";
import { SkierSprite } from "./skier-sprite";

const camera = { position: CAMERA_POSITION, fov: config.framing.cameraFovDegrees };

export function GameCanvas() {
  return (
    <Canvas flat gl={createRenderer} camera={camera}>
      <color attach="background" args={[palette.sky]} />
      <hemisphereLight args={["#ffffff", "#c3d0e6", 1.2]} />
      <directionalLight position={[2, 6, 3]} intensity={2} />
      <Simulation />
      <Drum />
      <PreviewTrees />
      <SkierSprite />
    </Canvas>
  );
}
