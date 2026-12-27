import type { ReactNode } from "react";
import styles from "./control-hints.module.css";

export type ControlIconName = "mouse-move" | "mouse-click" | "stick" | "pad-button";

const ICONS: Record<ControlIconName, ReactNode> = {
  "mouse-move": (
    <>
      <rect x="15" y="9" width="18" height="28" rx="9" fill="var(--ui-paper)" />
      <path d="M24 9v10M8 17l-5 6 5 6M40 17l5 6-5 6" fill="none" />
    </>
  ),
  "mouse-click": (
    <>
      <rect x="15" y="9" width="18" height="28" rx="9" fill="var(--ui-paper)" />
      <path d="M24 9v11h-9v-2a9 9 0 0 1 9-9Z" fill="var(--ui-pink)" />
    </>
  ),
  stick: (
    <>
      <circle cx="24" cy="24" r="19" fill="var(--ui-turquoise)" />
      <circle cx="28" cy="21" r="10" fill="var(--ui-paper)" />
    </>
  ),
  "pad-button": (
    <>
      <circle cx="24" cy="24" r="17" fill="var(--ui-yellow)" />
      <path d="m18 31 6-15 6 15M20.5 26h7" fill="none" />
    </>
  ),
};

/** Decorative: always pair it with text. */
export function ControlIcon({ name }: { name: ControlIconName }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={styles.icon}
      stroke="var(--ui-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}

export interface ControlHint {
  icon: ControlIconName;
  action: string;
  input: string;
}

export function ControlHints({ hints }: { hints: ControlHint[] }) {
  return (
    <dl className={styles.hints}>
      {hints.map(({ icon, action, input }) => (
        <div key={action}>
          <ControlIcon name={icon} />
          <dt>{action}</dt>
          <dd>{input}</dd>
        </div>
      ))}
    </dl>
  );
}
