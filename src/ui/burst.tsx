import type { ReactNode } from "react";
import styles from "./burst.module.css";
import { classNames } from "./class-names";

const SPIKES = 14;
const POINTS = Array.from({ length: SPIKES * 2 }, (_, i) => {
  const radius = i % 2 ? 37 : 48;
  const angle = (i * Math.PI) / SPIKES;
  return `${(50 + radius * Math.cos(angle)).toFixed(1)},${(50 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

export interface BurstProps {
  color?: "pink" | "turquoise" | "yellow";
  className?: string;
  children: ReactNode;
}

/** Star-shaped sticker for a few short words. */
export function Burst({ color = "yellow", className, children }: BurstProps) {
  return (
    <span className={classNames(styles.burst, className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polygon points={POINTS} fill={`var(--ui-${color})`} />
      </svg>
      <span>{children}</span>
    </span>
  );
}
