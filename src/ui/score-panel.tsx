import { classNames } from "./class-names";
import styles from "./score-panel.module.css";

export interface ScorePanelProps {
  score: number;
  /** Shown from 2 upwards. */
  multiplier?: number;
  /** In metres. */
  distance: number;
  className?: string;
}

export function ScorePanel({ score, multiplier = 1, distance, className }: ScorePanelProps) {
  return (
    <div className={classNames(styles.panel, className)}>
      <div className={styles.label}>Score</div>
      <div className={styles.score}>{score}</div>
      <div className={styles.distance}>{distance} m</div>
      {multiplier > 1 && (
        // The key replays the animation at each step.
        <div key={multiplier} className={styles.multiplier}>
          ×{multiplier}
        </div>
      )}
    </div>
  );
}
