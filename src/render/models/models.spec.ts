import { expect, it } from "vitest";
import { modelNames } from "./load-model";

const files = import.meta.glob<string>("/assets/models/*.glb", {
  eager: true,
  query: "?inline",
  import: "default",
});

/** Names of the objects in an exported model. */
function objectNames(model: string): string[] {
  const data = files[`/assets/models/${model}.glb`]!.split(",")[1]!;
  const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
  const length = new DataView(bytes.buffer).getUint32(12, true);
  const { nodes } = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
  return nodes.map(({ name }: { name: string }) => name).sort();
}

const characters = ["skier", "yeti", "beginner", "snowboarder", "dog"];

it("exports the parts that the game moves", () => {
  const pairs = ["arm", "forearm", "pole", "leg", "shin", "boot", "ski"].flatMap((part) => [
    `${part}-left`,
    `${part}-right`,
  ]);
  expect(objectNames("skier")).toEqual(
    ["body", "face", "hat-tip", "head", "skier", ...pairs].sort(),
  );
});

it("exports the parts of the yeti", () => {
  const pairs = ["arm", "forearm", "leg", "shin"].flatMap((part) => [
    `${part}-left`,
    `${part}-right`,
  ]);
  const names = ["body", "head", "face", "jaw", "face-jaw", ...pairs].map((part) => `yeti-${part}`);
  expect(objectNames("yeti")).toEqual(["yeti", ...names].sort());
});

it("exports the parts of the others", () => {
  const sides = (parts: string[]) => parts.flatMap((part) => [`${part}-left`, `${part}-right`]);
  const limbs = sides(["arm", "forearm", "leg", "shin", "boot"]);
  const parts = {
    beginner: ["body", "head", "face", "hat", ...limbs, ...sides(["pole", "ski"])],
    snowboarder: ["body", "head", "face", "board", ...limbs],
    dog: ["body", "head", "face", "jaw", "tail", ...sides(["leg-front", "leg-back"])],
  };
  for (const [name, names] of Object.entries(parts)) {
    expect(objectNames(name)).toEqual([name, ...names.map((part) => `${name}-${part}`)].sort());
  }
});

it("exports the scenery as single objects", () => {
  for (const name of modelNames.filter((name) => !characters.includes(name))) {
    expect(objectNames(name)).toEqual([name]);
  }
});
