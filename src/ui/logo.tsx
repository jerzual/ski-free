import type { CSSProperties } from "react";
import styles from "./logo.module.css";

const COLORS = ["pink", "yellow", "turquoise"];
const TILTS = [-7, 4, -3, 6, -5, 3];

/** Game title, one wobbly letter at a time. */
export function Logo({ text }: { text: string }) {
  let index = 0;
  return (
    <h1 className={styles.logo} aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} className={styles.word} aria-hidden>
          {[...word].map((letter, l) => {
            const i = index++;
            const style = {
              "--letter-color": `var(--ui-${COLORS[i % COLORS.length]})`,
              rotate: `${TILTS[i % TILTS.length]}deg`,
            } as CSSProperties;
            return (
              <span key={l} className={styles.letter} style={style}>
                {letter}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
