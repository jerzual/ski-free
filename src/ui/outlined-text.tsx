import type { ComponentProps } from "react";
import { classNames } from "./class-names";
import styles from "./outlined-text.module.css";

export interface OutlinedTextProps extends ComponentProps<"span"> {
  color?: "pink" | "turquoise" | "yellow" | "paper";
  size?: "small" | "medium" | "large";
}

/** Coloured text with a thick black border, readable over anything. */
export function OutlinedText({
  color = "yellow",
  size = "medium",
  className,
  ...props
}: OutlinedTextProps) {
  return (
    <span className={classNames(styles.text, styles[color], styles[size], className)} {...props} />
  );
}
