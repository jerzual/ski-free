import { describe, expect, it } from "vitest";
import { config } from "../game/config";
import { createRun, type RunEvent } from "../game/run";
import { createRunWatcher, cueOf, type EventContext, scoreNote, skiingSound } from "./cues";
import { isInScale } from "./theory";

const context = (hasMetYeti = true): EventContext => ({
  run: createRun("a"),
  song: { root: 33, scale: "aeolian" },
  hasMetYeti,
});

describe("events", () => {
  it("scores in the key of the song, higher with each multiplier", () => {
    const notes = [1, 2, 3, 4, 5, 6, 7].map((multiplier) => scoreNote(33, "dorian", multiplier));
    expect(notes).toEqual([...new Set(notes)].sort((a, b) => a - b));
    for (const note of notes) expect(isInScale(note, 33, "dorian")).toBe(true);
  });

  it("comes from the side where it happened", () => {
    const score = (x: number): RunEvent => ({
      type: "score",
      points: 10,
      place: { event: "gate", x, y: 0 },
    });
    expect(cueOf(score(5), context())).toMatchObject({ type: "score", pan: expect.any(Number) });
    const pans = [-50, -5, 5, 50].map((x) => {
      const cue = cueOf(score(x), context());
      return cue?.type === "score" ? cue.pan : 0;
    });
    expect(pans).toEqual([...pans].sort((a, b) => a - b));
    expect(pans[0]).toBe(-0.8);
  });

  it("keeps the yeti a surprise until the first meal", () => {
    for (const type of ["yetiComes", "yetiLeaves"] as const) {
      expect(cueOf({ type }, context(false))).toBeNull();
      expect(cueOf({ type }, context(true))).not.toBeNull();
    }
    expect(cueOf({ type: "eaten" }, context(false))).toMatchObject({ type: "roar", isFar: false });
  });
});

describe("the watcher", () => {
  const dt = 1 / 60;

  it("hears a jump, a trick and the landing, once each", () => {
    const { skier, yeti } = createRun("a");
    const watch = createRunWatcher();
    const look = () => watch({ skier, yeti, npcs: [] }, dt);
    expect(look()).toEqual([]);
    Object.assign(skier, { state: "airborne", launchedBy: "ramp" });
    expect(look()).toEqual([{ type: "launch", cause: "ramp" }]);
    expect(look()).toEqual([]);
    skier.hasTrick = true;
    expect(look()).toEqual([{ type: "trick" }]);
    expect(look()).toEqual([]);
    skier.state = "skiing";
    expect(look()).toEqual([{ type: "land", cause: "ramp" }]);
    expect(look()).toEqual([]);
  });

  it("leaves a crash in the air to its own event", () => {
    const { skier, yeti } = createRun("a");
    const watch = createRunWatcher();
    skier.state = "airborne";
    watch({ skier, yeti, npcs: [] }, dt);
    skier.state = "crashed";
    expect(watch({ skier, yeti, npcs: [] }, dt)).toEqual([]);
  });

  it("hears the four bites of the meal", () => {
    const { skier, yeti } = createRun("a");
    const watch = createRunWatcher();
    skier.state = "eaten";
    yeti.state = "eating";
    const cues = [];
    for (yeti.seconds = 0; yeti.seconds < config.yeti.eatSeconds; yeti.seconds += dt) {
      cues.push(...watch({ skier, yeti, npcs: [] }, dt));
    }
    expect(cues).toEqual([0, 1, 2, 3].map((index) => ({ type: "bite", index })));
  });

  it("hears the dog bark from time to time, not at every frame", () => {
    const { skier, yeti } = createRun("a");
    const watch = createRunWatcher();
    const place = { x: 3, y: 1, previousX: 3, previousY: 1 };
    const dog = { ...place, id: 0, kind: "dog", state: "riding", look: 0 } as const;
    const npcs = [{ ...dog, heading: 0, targetHeading: 0, turnSeconds: 0, tumbleSeconds: 0 }];
    let barks = 0;
    for (let i = 0; i < 3 / dt; i++) barks += watch({ skier, yeti, npcs }, dt).length;
    expect(barks).toBe(2);
  });
});

it("hears the skis louder with speed, sharper in turns, and not in the air", () => {
  const skis = (speed: number, turn = 0, state: "skiing" | "airborne" = "skiing") =>
    skiingSound({ state, speed, heading: 0 }, turn);
  expect(skis(0)).toEqual({ glide: 0, edge: 0 });
  expect(skis(10).glide).toBeGreaterThan(skis(4).glide);
  expect(skis(10, 4).edge).toBeGreaterThan(skis(10).edge);
  expect(skis(10, 4, "airborne")).toEqual({ glide: 0, edge: 0 });
});
