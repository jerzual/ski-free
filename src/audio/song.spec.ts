import { describe, expect, it } from "vitest";
import { createRng } from "../game/rng";
import { chopBar, FIXED_SLICES } from "./chop";
import { JUNGLE_BREAKS } from "./patterns";
import { createSong, FORM, sectionKind } from "./song";
import { isInScale } from "./theory";
import { DRUMS, type Section } from "./track";

const SEEDS = Array.from({ length: 200 }, (_, i) => `seed-${i}`);
const SECTIONS = Array.from({ length: FORM.length + 2 }, (_, i) => i);

const layersOf = ({ notes }: Section) => new Set(notes.map(({ layer }) => layer));

it("gives the same song for the same seed, whatever the order of the sections", () => {
  const forwards = SECTIONS.map((i) => createSong("a").section(i));
  const song = createSong("a");
  const backwards = [...SECTIONS].reverse().map((i) => song.section(i));
  expect(backwards.reverse()).toEqual(forwards);
});

it("gives a different song for each seed", () => {
  const drops = SEEDS.map((seed) => JSON.stringify(createSong(seed).section(2)));
  expect(new Set(drops).size).toBe(SEEDS.length);
});

it("varies a section when it comes back", () => {
  const song = createSong("a");
  expect(sectionKind(FORM.length)).toBe("groove");
  expect(song.section(FORM.length)).not.toEqual(song.section(1));
});

it("only has notes of the scale, inside their section", () => {
  for (const seed of SEEDS) {
    const song = createSong(seed);
    for (const index of SECTIONS) {
      const { steps, notes } = song.section(index);
      for (const note of notes) {
        const length = note.layer === "drums" ? 1 : note.steps;
        if (note.step < 0 || note.step + length > steps) throw new Error(`${seed}: too long`);
        if (note.layer === "drums") continue;
        for (const midi of [note.midi, note.slideFrom ?? note.midi]) {
          if (!isInScale(midi, song.root, song.scale)) throw new Error(`${seed}: wrong ${midi}`);
        }
      }
    }
  }
});

it("builds up from the intro to the drop", () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const [intro, , drop, , breakdown] = SECTIONS.map((i) => createSong(seed).section(i));
    expect(layersOf(intro!)).toEqual(new Set(["drums", "stab", "pad"]));
    expect(layersOf(drop!)).toEqual(new Set(["drums", "bass", "stab", "pad"]));
    expect(breakdown!.notes.length).toBeLessThan(drop!.notes.length / 2);
  }
});

describe("chopping", () => {
  it("never moves the first beat and the main snares", () => {
    for (const seed of SEEDS) {
      for (const { main, answer } of JUNGLE_BREAKS) {
        for (const bar of [main, answer]) {
          const chopped = chopBar(bar, 1, createRng(seed));
          for (const drum of DRUMS) {
            expect(chopped[drum]).toHaveLength(16);
            for (const slice of FIXED_SLICES) {
              const [start, end] = [slice * 2, slice * 2 + 2];
              const original = bar[drum]?.slice(start, end) ?? "..";
              expect(chopped[drum]!.slice(start, end)).toBe(original);
            }
          }
        }
      }
    }
  });

  it("does rearrange the rest", () => {
    const { main } = JUNGLE_BREAKS[0];
    const results = SEEDS.map((seed) => chopBar(main, 0.45, createRng(seed)).snare);
    expect(new Set(results).size).toBeGreaterThan(20);
  });
});
