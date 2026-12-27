import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three/webgpu";
import { createToonMaterial } from "./toon-material";

const material = createToonMaterial("#ff2e93");

/** Proves that the renderer and the cel shading work. Replaced by the drum in milestone 1. */
export function Placeholder() {
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (mesh.current) mesh.current.rotation.y += delta * 0.6;
  });

  return (
    <mesh ref={mesh} material={material}>
      <torusKnotGeometry args={[1, 0.36, 160, 24]} />
    </mesh>
  );
}
