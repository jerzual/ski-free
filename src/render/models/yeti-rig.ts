import { Group, Quaternion } from "three/webgpu";
import type { Yeti } from "../../game/yeti";
import type { Model } from "./load-model";
import { addOutline } from "./model-material";
import { slopeOrientation, uprightOrientation } from "./place-model";
import { kneeAngle } from "./skier-pose";
import { yetiPose, type YetiPose } from "./yeti-pose";

/** 0 stands straight out of the slope, 1 is vertical. */
const UPRIGHT = 0.85;
/** Higher moves faster from one pose to the next: about 1 / rate seconds. */
const POSE_RATE = 18;

const upright = new Quaternion();
const facing = new Quaternion();

/** Assembles the parts of the yeti, and moves them to follow the state of the game. */
export function createYetiRig({ parts }: Model) {
  const root = new Group();
  const standing = new Group();
  standing.add(parts.body!, parts["leg-left"]!, parts["leg-right"]!);
  root.add(standing);
  addOutline(root);

  const hips = parts.body!.position.y;
  const legLength = -parts["shin-left"]!.position.y * 2;
  let pose: YetiPose | null = null;

  return {
    root,
    /** `heading` is where the yeti looks, like the one of the skier. */
    update(yeti: Pick<Yeti, "state" | "seconds">, heading: number, delta: number) {
      slopeOrientation(0, standing.quaternion);
      standing.quaternion.slerp(uprightOrientation(0, upright), UPRIGHT);
      standing.quaternion.multiply(uprightOrientation(heading, facing));

      const target = yetiPose(yeti);
      const progress = pose ? 1 - Math.exp(-POSE_RATE * delta) : 1;
      pose ??= target;
      const approach = (from: number, to: number) => from + (to - from) * progress;
      for (const key of ["body", "head", "jaw", "belly", "crouch", "hop"] as const) {
        pose[key] = approach(pose[key], target[key]);
      }
      for (const key of ["armForward", "armOut", "elbow", "legForward", "knee"] as const) {
        pose[key] = [
          approach(pose[key][0], target[key][0]),
          approach(pose[key][1], target[key][1]),
        ];
      }

      const height = hips - pose.crouch + pose.hop;
      parts.body!.position.y = height;
      parts.body!.rotation.x = pose.body;
      parts.body!.scale.set(pose.belly, 1, pose.belly);
      parts.head!.rotation.x = pose.head;
      parts.jaw!.rotation.x = pose.jaw;

      const bend = kneeAngle(pose.crouch, legLength);
      for (const [name, sign, i] of [
        ["left", 1, 0],
        ["right", -1, 1],
      ] as const) {
        parts[`arm-${name}`]!.rotation.set(-pose.armForward[i], 0, sign * pose.armOut[i]);
        parts[`forearm-${name}`]!.rotation.x = -pose.elbow[i];
        parts[`leg-${name}`]!.position.y = height;
        parts[`leg-${name}`]!.rotation.x = -pose.legForward[i] - bend;
        parts[`shin-${name}`]!.rotation.x = pose.knee[i] + bend * 2;
      }
    },
  };
}
