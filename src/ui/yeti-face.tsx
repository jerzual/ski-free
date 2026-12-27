export interface YetiFaceProps {
  /** From 0 (calm) to 1 (furious). */
  anger: number;
  className?: string;
}

const INK = { stroke: "var(--ui-ink)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** Decorative: always pair it with text or a meter. */
export function YetiFace({ anger, className }: YetiFaceProps) {
  const brow = -12 + anger * 36;
  const mouth = 3 + anger * 17;
  // Same colours as the meter: turquoise, then yellow, then pink.
  const [from, to] = anger < 0.5 ? ["turquoise", "yellow"] : ["yellow", "pink"];
  const mix = Math.round((anger < 0.5 ? anger : anger - 0.5) * 200);
  const top = 72 - anger * 6;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path
        {...INK}
        fill="#f4f6ff"
        d="M50 6 58 13 68 7 72 17 84 16 83 28 94 33 88 44 97 54 88 61 92 73 80 76 78 88 66 86 59 96 50 89 41 96 34 86 22 88 20 76 8 73 12 61 3 54 12 44 6 33 17 28 16 16 28 17 32 7 42 13Z"
      />
      <path
        {...INK}
        fill={`color-mix(in srgb, var(--ui-${to}) ${mix}%, var(--ui-${from}))`}
        d="M50 32C62 22 80 28 80 48 80 72 68 86 50 86S20 72 20 48C20 28 38 22 50 32Z"
      />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
          <circle {...INK} cx="15" cy="49" r="9" fill="#fff" />
          <circle cx={14 - anger * 3} cy="50" r="4" fill="var(--ui-ink)" />
          <path
            d="M3 37H27"
            stroke="var(--ui-ink)"
            strokeWidth="7"
            strokeLinecap="round"
            transform={`rotate(${-brow} 15 37)`}
          />
        </g>
      ))}
      <path
        {...INK}
        strokeWidth={3}
        fill="var(--ui-ink)"
        d={`M34 ${top}Q50 ${top + 4 - anger * 6} 66 ${top}C64 ${top + mouth} 36 ${top + mouth} 34 ${top}Z`}
      />
      <path
        fill="#fff"
        d={`M38 ${top}h7l-3.5 ${3 + anger * 7}ZM55 ${top}h7l-3.5 ${3 + anger * 7}Z`}
      />
    </svg>
  );
}
