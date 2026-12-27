import { classNames } from "./class-names";
import { YetiFace } from "./yeti-face";
import styles from "./yeti-meter.module.css";

export interface YetiMeterProps {
  /** From 0 (calm) to 1 (starving). */
  value: number;
  className?: string;
}

function mood(value: number): "Calm" | "Hungry" | "Furious" {
  if (value < 0.4) return "Calm";
  return value < 0.75 ? "Hungry" : "Furious";
}

/** Yeti face next to a gauge: both get worse as hunger rises. */
export function YetiMeter({ value, className }: YetiMeterProps) {
  const hunger = Math.min(1, Math.max(0, value));
  const label = mood(hunger);
  return (
    <div className={classNames(styles.meter, styles[label.toLowerCase()], className)}>
      <div
        className={styles.track}
        role="meter"
        aria-label="Yeti hunger"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hunger * 100)}
        aria-valuetext={label}
      >
        <div className={styles.fill} style={{ width: `${hunger * 100}%` }} />
        <span className={styles.label}>{label}</span>
      </div>
      <YetiFace anger={hunger} className={styles.face} />
    </div>
  );
}
