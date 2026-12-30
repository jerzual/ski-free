import type { CanvasProps } from "@react-three/fiber";
import { WebGPURenderer } from "three/webgpu";

type DefaultGLProps = Parameters<Extract<CanvasProps["gl"], (props: never) => unknown>>[0];

/**
 * Browsers without access to the graphics card may offer a WebGPU that runs on the processor, a
 * hundred times slower. WebGL 2 is then much faster.
 */
async function hasHardwareWebGPU(): Promise<boolean> {
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  return Boolean(adapter && !adapter.info?.isFallbackAdapter);
}

/**
 * Uses WebGPU when available, and WebGL 2 otherwise.
 * Add `?renderer=webgl` to the URL to test the fallback in a browser that supports WebGPU.
 */
export async function createRenderer({ canvas, antialias, alpha }: DefaultGLProps) {
  const forceWebGL =
    new URLSearchParams(window.location.search).get("renderer") === "webgl" ||
    !(await hasHardwareWebGPU());
  const renderer = new WebGPURenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias,
    alpha,
    powerPreference: "high-performance",
    forceWebGL,
  });
  await renderer.init();
  if (import.meta.env.DEV) {
    const isWebGPU = "isWebGPUBackend" in renderer.backend;
    console.info(`Renderer backend: ${isWebGPU ? "WebGPU" : "WebGL 2"}`);
  }
  return renderer;
}
