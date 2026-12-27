import type { ReactNode } from "react";
import styles from "./alert-banner.module.css";
import { classNames } from "./class-names";

/** Danger message, announced at once by screen readers. */
export function AlertBanner({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p role="alert" className={classNames(styles.banner, className)}>
      <span>{children}</span>
    </p>
  );
}
