import { createRng } from "../game/rng";

/** White noise between -1 and 1. Always the same for a given name. */
export function createNoise(name: string, length: number): Float32Array<ArrayBuffer> {
  const rng = createRng("audio", "noise", name);
  return Float32Array.from({ length }, () => rng.range(-1, 1));
}

/** Curve of a soft saturation, like an overloaded tape: more drive adds more harmonics. */
export function saturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const size = 1025;
  return Float32Array.from({ length: size }, (_, i) => {
    return Math.tanh(((i / (size - 1)) * 2 - 1) * drive) / Math.tanh(drive);
  });
}
