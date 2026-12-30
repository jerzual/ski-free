import { type ComponentProps, type CSSProperties, useId } from "react";
import { classNames } from "./class-names";
import styles from "./slider.module.css";

export interface SliderProps extends Omit<
  ComponentProps<"input">,
  "type" | "value" | "onChange" | "min" | "max"
> {
  label: string;
  /** From 0 to 100. */
  value: number;
  onChange(value: number): void;
}

/** Sets a percentage. */
export function Slider({
  label,
  value,
  onChange,
  step = 10,
  id,
  className,
  ...props
}: SliderProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  return (
    <div className={classNames(styles.slider, className)}>
      <label htmlFor={inputId}>{label}</label>
      <output htmlFor={inputId}>{value}%</output>
      <input
        id={inputId}
        type="range"
        min={0}
        max={100}
        step={step}
        value={value}
        aria-valuetext={`${value}%`}
        style={{ "--value": `${value}%` } as CSSProperties}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        {...props}
      />
    </div>
  );
}
