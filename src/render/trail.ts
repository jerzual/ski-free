export interface TrailPoint {
  x: number;
  y: number;
  heading: number;
  /** Whether the snow is marked from the previous point to this one. */
  isJoined: boolean;
}

/** Distance between two points. Short enough for smooth turns. */
const SPACING = 0.3;
/** Longer than what is visible, except after zigzagging a lot in the same place. */
export const MAX_TRAIL_POINTS = 240;

/** Where the skis have touched the snow, oldest first. The last point follows the skier. */
export function createTrail() {
  const points: TrailPoint[] = [];
  let wasOnSnow = false;

  return {
    points,
    clear() {
      points.length = 0;
      wasOnSnow = false;
    },
    record(x: number, y: number, heading: number, isOnSnow: boolean) {
      if (isOnSnow) {
        const fixed = points.at(-2);
        const last = points.at(-1);
        if (!wasOnSnow || !last) {
          points.push({ x, y, heading, isJoined: false }, { x, y, heading, isJoined: true });
        } else if (fixed && Math.hypot(x - fixed.x, y - fixed.y) < SPACING) {
          Object.assign(last, { x, y, heading });
        } else {
          Object.assign(last, { x, y, heading });
          points.push({ x, y, heading, isJoined: true });
        }
        if (points.length > MAX_TRAIL_POINTS) points.splice(0, points.length - MAX_TRAIL_POINTS);
      }
      wasOnSnow = isOnSnow;
    },
  };
}
