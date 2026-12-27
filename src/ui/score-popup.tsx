import { OutlinedText, type OutlinedTextProps } from "./outlined-text";
import styles from "./score-popup.module.css";

export interface ScorePopupProps {
  points: number;
  /** Where the points were scored, in pixels from the top left of the positioned parent. */
  x: number;
  y: number;
  /** Called once the popup has faded out: remove it then. */
  onDone?(): void;
}

/** The more points, the louder. */
function look(points: number): Pick<OutlinedTextProps, "color" | "size"> {
  if (points < 25) return { color: "turquoise", size: "small" };
  if (points < 100) return { color: "yellow", size: "medium" };
  return { color: "pink", size: "large" };
}

/** Points that pop up where they were scored, float up and fade out. */
export function ScorePopup({ points, x, y, onDone }: ScorePopupProps) {
  return (
    <span className={styles.anchor} style={{ left: x, top: y }}>
      <OutlinedText {...look(points)} className={styles.popup} onAnimationEnd={onDone}>
        +{points}
      </OutlinedText>
    </span>
  );
}
