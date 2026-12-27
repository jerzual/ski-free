const MAX_LENGTH = 32;

/** Short and easy to share. The only use of unseeded randomness in the game. */
export function randomSeed(): string {
  return Math.floor(Math.random() * 36 ** 6)
    .toString(36)
    .padStart(6, "0");
}

export function normalizeSeed(input: string | null | undefined): string | null {
  return input?.trim().slice(0, MAX_LENGTH) || null;
}

/** Reads `?seed=` from a URL query string, or picks a random seed. */
export function initialSeed(search: string): string {
  return normalizeSeed(new URLSearchParams(search).get("seed")) ?? randomSeed();
}
