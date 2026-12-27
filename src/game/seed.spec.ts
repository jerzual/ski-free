import { expect, it } from "vitest";
import { initialSeed, randomSeed } from "./seed";

it("uses the seed from the URL", () => {
  expect(initialSeed("?seed=big%20yeti")).toBe("big yeti");
});

it("falls back to a random seed when it is missing or blank", () => {
  expect(initialSeed("")).toMatch(/^[0-9a-z]{6}$/);
  expect(initialSeed("?seed=%20")).toMatch(/^[0-9a-z]{6}$/);
});

it("limits the length of a seed", () => {
  expect(initialSeed(`?seed=${"a".repeat(100)}`)).toHaveLength(32);
});

it("generates short seeds", () => {
  expect(randomSeed()).toMatch(/^[0-9a-z]{6}$/);
});
