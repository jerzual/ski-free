import type { ComponentProps, ReactNode } from "react";
import styles from "./card.module.css";
import { classNames } from "./class-names";

export interface CardProps extends Omit<ComponentProps<"section">, "title"> {
  /** Shown on a tilted label over the top edge. */
  title?: ReactNode;
  titleLevel?: "h1" | "h2" | "h3";
  color?: "pink" | "turquoise" | "yellow" | "purple";
  pattern?: "dots" | "stripes" | "zigzag" | "squiggle";
}

/** Panel with a patterned top strip. */
export function Card({
  title,
  titleLevel: Title = "h2",
  color = "turquoise",
  pattern = "dots",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <section className={classNames(styles.card, styles[color], className)} {...props}>
      <div className={classNames(styles.strip, styles[pattern])} aria-hidden />
      {title && <Title className={styles.title}>{title}</Title>}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
