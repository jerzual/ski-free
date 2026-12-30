import { Group, Quaternion } from "three/webgpu";
import { config } from "../../game/config";
import type { Npc, NpcKind } from "../../game/npcs";
import { palette } from "../palette";
import { loadModel, type Model, setMainColour } from "./load-model";
import { addOutline } from "./model-material";
import { beginnerPose, dogPose, snowboarderPose } from "./npc-pose";
import { slopeOrientation, uprightOrientation } from "./place-model";
import type { PoseInput } from "./skier-pose";
import { createSkierRig } from "./skier-rig";

export interface NpcInput extends Pick<Npc, "state" | "tumbleSeconds"> {
  /** Where they look, which is not where they go when the dog barks. */
  heading: number;
  isBarking: boolean;
}

export interface NpcRig {
  root: Group;
  update(npc: NpcInput, seconds: number, delta: number): void;
  /** `look` is a random number, from 0 to 1. */
  setLook(look: number): void;
}

/** Share of the way done in a frame. Higher rates are faster. */
const approach = (rate: number, delta: number) => 1 - Math.exp(-rate * delta);

const standing = { speed: 0, trickSeconds: 0, crashSeconds: 0 };

function createBeginner(model: Model) {
  const { root, update } = createSkierRig(model);
  return {
    root,
    update({ state, heading }: NpcInput, seconds: number, delta: number) {
      const isTumbling = state === "tumbling";
      const skier: PoseInput = { ...standing, state: isTumbling ? "crashed" : "skiing", heading };
      update(skier, delta, beginnerPose(seconds, isTumbling));
      // Lost in the fall.
      model.parts.hat!.visible = !isTumbling;
    },
  };
}

/** Below this angle, snowboarders keep the same side in front. */
const SWITCH_ANGLE = 0.12;
const SWITCH_RATE = 7;
const { tumbleSeconds: flipSeconds } = config.npcs.snowboarder;

function createSnowboarder(model: Model) {
  const { root, update } = createSkierRig(model);
  let side = 1;
  let targetSide = 1;
  return {
    root,
    update({ state, heading, tumbleSeconds }: NpcInput, _: number, delta: number) {
      // They turn around, to always face the camera rather than the mountain.
      if (Math.abs(heading) > SWITCH_ANGLE) targetSide = heading > 0 ? -1 : 1;
      side += (targetSide - side) * approach(SWITCH_RATE, delta);

      const isTumbling = state === "tumbling";
      const progress = isTumbling ? Math.max(0, tumbleSeconds) / flipSeconds : 0;
      const rider: PoseInput = {
        ...standing,
        state: "airborne",
        heading: heading + (side * Math.PI) / 2,
        // One flip over what they hit.
        trickSeconds: progress * config.skier.trickSeconds,
      };
      update(rider, delta, snowboarderPose(side, Math.min(1, Math.abs(heading)), isTumbling));
    },
  };
}

/** 0 stands straight out of the slope, 1 is vertical. */
const DOG_UPRIGHT = 0.7;
const SIT_ANGLE = 0.32;
const SIT_DROP = 0.18;
const upright = new Quaternion();
const facing = new Quaternion();

function createDog({ parts }: Model) {
  const root = new Group();
  const stance = new Group();
  const legs = (["front-left", "front-right", "back-left", "back-right"] as const).map(
    (name) => parts[`leg-${name}`]!,
  );
  stance.add(parts.body!, ...legs);
  root.add(stance);
  addOutline(root);
  const hips = parts.body!.position.y;
  let sitting = 0;
  let turned: number | null = null;

  return {
    root,
    update({ heading, isBarking }: NpcInput, seconds: number, delta: number) {
      turned = turned === null ? heading : turned + (heading - turned) * approach(8, delta);
      slopeOrientation(0, stance.quaternion);
      stance.quaternion.slerp(uprightOrientation(0, upright), DOG_UPRIGHT);
      stance.quaternion.multiply(uprightOrientation(turned, facing));

      const pose = dogPose(seconds, isBarking);
      sitting += (pose.sit - sitting) * approach(8, delta);
      parts.body!.rotation.x = -SIT_ANGLE * sitting;
      parts.body!.position.y = hips - SIT_DROP * sitting;
      parts.head!.rotation.x = pose.head + SIT_ANGLE * sitting;
      parts.jaw!.rotation.x = pose.jaw;
      parts.tail!.rotation.z = pose.tail;
      legs.forEach((leg, i) => {
        const isBack = i >= 2;
        const swing = (i === 0 || i === 3 ? 1 : -1) * pose.step * 0.5;
        // Back legs fold forward to sit.
        leg.rotation.x = swing - (isBack ? 1.35 * sitting : 0);
        leg.position.y = hips - (isBack ? 0.33 * sitting : 0);
      });
    },
  };
}

const create = { beginner: createBeginner, snowboarder: createSnowboarder, dog: createDog };

export async function loadNpcRig(kind: NpcKind): Promise<NpcRig> {
  const model = await loadModel(kind);
  const { outfits } = palette;
  return {
    ...create[kind](model),
    setLook(look) {
      const index = Math.min(outfits.length - 1, Math.floor(look * outfits.length));
      setMainColour(model, outfits[index]!);
    },
  };
}
