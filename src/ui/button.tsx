import type { ComponentProps } from "react";
import styles from "./button.module.css";
import { classNames } from "./class-names";

export interface ButtonProps extends ComponentProps<"button"> {
  color?: "pink" | "turquoise" | "yellow" | "paper";
  size?: "small" | "medium" | "large";
}

export function Button({
  color = "paper",
  size = "medium",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classNames(styles.button, styles[color], styles[size], className)}
      {...props}
    />
  );
}
