const degrees = (value: number) => (value * Math.PI) / 180;

export const skierFrames = [
  "characters/skier/ski-down",
  "characters/skier/ski-down-right-2",
  "characters/skier/ski-down-right-1",
  "characters/skier/ski-right",
] as const;

export type SkierFrame = (typeof skierFrames)[number];

/** The sprites only face right: negative headings use them mirrored. */
export function skierFrame(heading: number): SkierFrame {
  const angle = Math.abs(heading);
  if (angle < degrees(15)) return "characters/skier/ski-down";
  if (angle < degrees(45)) return "characters/skier/ski-down-right-2";
  if (angle < degrees(75)) return "characters/skier/ski-down-right-1";
  return "characters/skier/ski-right";
}
