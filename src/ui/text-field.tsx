import { type ComponentProps, useId } from "react";
import { classNames } from "./class-names";
import styles from "./text-field.module.css";

export interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  hint?: string;
}

export function TextField({ label, hint, id, className, ...props }: TextFieldProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const hintId = `${inputId}-hint`;
  return (
    <div className={classNames(styles.field, className)}>
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} aria-describedby={hint ? hintId : undefined} {...props} />
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}
