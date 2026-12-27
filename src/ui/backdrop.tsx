import type { ComponentProps } from "react";
import styles from "./backdrop.module.css";
import { classNames } from "./class-names";

const TRIANGLE = <path d="M50 10 92 86 8 82Z" />;
const RING = <circle cx="50" cy="50" r="34" fill="none" strokeWidth="20" />;
const HALF = <path d="M8 62a42 42 0 0 1 84 0Z" />;
const ZIGZAG = <path d="m4 62 18-26 18 26 18-26 18 26 18-26" fill="none" strokeWidth="13" />;
const SQUIGGLE = (
  <path d="M6 50q11-34 22 0t22 0 22 0 22 0" fill="none" strokeWidth="13" strokeLinecap="round" />
);

/** Position in %, size in rem. Kept to the sides, so the content stays readable. */
const SHAPES = [
  { shape: TRIANGLE, color: "yellow", x: 7, y: 14, size: 7, tilt: -14 },
  { shape: SQUIGGLE, color: "pink", x: 20, y: 34, size: 8, tilt: 18 },
  { shape: RING, color: "turquoise", x: 8, y: 62, size: 6, tilt: 0 },
  { shape: ZIGZAG, color: "purple", x: 19, y: 86, size: 9, tilt: -10 },
  { shape: HALF, color: "pink", x: 92, y: 18, size: 8, tilt: 24 },
  { shape: ZIGZAG, color: "yellow", x: 81, y: 38, size: 8, tilt: 12 },
  { shape: TRIANGLE, color: "turquoise", x: 93, y: 60, size: 6, tilt: 32 },
  { shape: SQUIGGLE, color: "purple", x: 82, y: 85, size: 9, tilt: -16 },
] as const;

export interface BackdropProps extends ComponentProps<"div"> {
  /** Turn off when something behind must stay readable, like the HUD. */
  shapes?: boolean;
}

/** Fills its positioned parent, dims what is behind and centres its content. */
export function Backdrop({ shapes = true, className, children, ...props }: BackdropProps) {
  return (
    <div className={classNames(styles.backdrop, className)} {...props}>
      {shapes && (
        <div className={styles.shapes} aria-hidden>
          {SHAPES.map(({ shape, color, x, y, size, tilt }, i) => (
            <svg
              key={i}
              viewBox="0 0 100 100"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `${size}rem`,
                rotate: `${tilt}deg`,
                fill: `var(--ui-${color})`,
                stroke: `var(--ui-${color})`,
              }}
            >
              {shape}
            </svg>
          ))}
        </div>
      )}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
