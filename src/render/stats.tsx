import { addAfterEffect, addEffect, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { WebGPURenderer } from "three/webgpu";

/** Add `?stats` to the URL to show the frame rate. */
export const hasStats = new URLSearchParams(window.location.search).has("stats");

const UPDATE_MILLISECONDS = 500;

/**
 * Frame rate, longest frame, average time spent by our code and three.js in a frame, and number of
 * objects drawn. The time spent by the graphics card only shows in the first two.
 */
export function Stats() {
  const renderer = useThree((state) => state.gl) as unknown as WebGPURenderer;

  useEffect(() => {
    const element = document.createElement("output");
    element.style.cssText =
      "position:fixed;bottom:0;left:0;padding:4px 8px;background:#000c;color:#fff;font:12px/1.4 monospace;pointer-events:none";
    document.body.append(element);
    const backend = "isWebGPUBackend" in renderer.backend ? "WebGPU" : "WebGL 2";

    let periodStart = performance.now();
    let frameStart = periodStart;
    let frames = 0;
    let longest = 0;
    let busy = 0;

    const removeBefore = addEffect(() => {
      const now = performance.now();
      longest = Math.max(longest, now - frameStart);
      frameStart = now;
    });
    const removeAfter = addAfterEffect(() => {
      const now = performance.now();
      busy += now - frameStart;
      frames++;
      const elapsed = now - periodStart;
      if (elapsed < UPDATE_MILLISECONDS) return;
      element.textContent = [
        `${Math.round((frames * 1000) / elapsed)} fps`,
        `longest ${longest.toFixed(1)} ms`,
        `code ${(busy / frames).toFixed(1)} ms`,
        `${renderer.info.render.drawCalls} draws`,
        backend,
      ].join(" | ");
      periodStart = now;
      frames = longest = busy = 0;
    });
    return () => {
      removeBefore();
      removeAfter();
      element.remove();
    };
  }, [renderer]);

  return null;
}
