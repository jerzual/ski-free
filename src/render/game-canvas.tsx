import { Canvas } from "@react-three/fiber";
import { createRenderer } from "./renderer";
import { Placeholder } from "./placeholder";

export function GameCanvas() {
  return (
    <Canvas flat gl={createRenderer} camera={{ position: [0, 0, 6], fov: 40 }}>
      <color attach="background" args={["#35e0e6"]} />
      <hemisphereLight args={["#ffffff", "#7b2ff7", 0.8]} />
      <directionalLight position={[3, 5, 4]} intensity={3} />
      <Placeholder />
    </Canvas>
  );
}
