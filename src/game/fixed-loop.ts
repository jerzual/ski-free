/**
 * Runs `step` at a fixed rate, whatever the display's refresh rate. The returned function takes
 * the frame duration, and gives how far the display is between the last two steps, from 0 to 1.
 */
export function createFixedLoop(step: () => void, stepSeconds: number, maxFrameSeconds: number) {
  let pending = 0;
  return (frameSeconds: number): number => {
    pending += Math.min(frameSeconds, maxFrameSeconds);
    while (pending >= stepSeconds) {
      step();
      pending -= stepSeconds;
    }
    return pending / stepSeconds;
  };
}
