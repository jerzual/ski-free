import { Group, Quaternion, Vector3 } from "three/webgpu";
import type { Model } from "./load-model";
import { addOutline } from "./model-material";
import { slopeOrientation, uprightOrientation } from "./place-model";
import { flipAngle, kneeAngle, type PoseInput, skierPose, type SkierPose } from "./skier-pose";
import { bitesAt } from "./yeti-pose";

/** 0 stands straight out of the slope, 1 is vertical. */
const UPRIGHT = 0.8;
/** Higher moves faster from one pose to the next: about 1 / rate seconds. */
const POSE_RATE = 12;
/** The skier flips around this height. */
const FLIP_CENTRE = 1;
/** Falling and getting up are slower. */
const CRASH_RATE = 6;
/** Lean into turns, for each radian per second, and at most. */
const LEAN = 0.09;
const MAX_LEAN = 0.35;
/** Skis take off more slowly than the rest of the body moves, and land at once. */
const SKI_RATE = 6;
/** Height of the skis in the boots. */
const SKI_HEIGHT = -0.15;
/** Raises the skier, to keep the outline of the skis above the snow. */
const CLEARANCE = 0.07;

const UP = new Vector3(0, 1, 0);
const FORWARD = new Vector3(0, 0, 1);
const upright = new Quaternion();
const facing = new Quaternion();
const slope = new Quaternion();
const foot = new Quaternion();
const lifted = new Quaternion();
const turnOut = new Quaternion();
const leaning = new Quaternion();
const shinInverse = new Quaternion();
const normal = new Vector3();
const up = new Vector3();
const side = new Vector3();

/** What disappears with each bite of the yeti. */
const EDIBLE = [
  /^(head|face|hat-tip)$/,
  /^(body|arm|forearm|pole)/,
  /^(leg|shin)/,
  /^(boot|ski)-/,
] as const;

/**
 * Assembles the parts of a skier, and moves them to follow the state of the game. Also works for
 * beginners, and for snowboarders: both of their feet are on one board.
 */
export function createSkierRig({ parts }: Model) {
  const root = new Group();
  const standing = new Group();
  const stance = new Group().add(standing);
  standing.add(parts.body!, parts["leg-left"]!, parts["leg-right"]!);
  for (const side of ["left", "right"]) {
    const ski = parts[`ski-${side}`];
    ski?.position.set(0, SKI_HEIGHT, 0);
    if (ski) parts[`boot-${side}`]!.add(ski);
  }
  const { board } = parts;
  if (board) stance.add(board);
  root.add(stance);
  addOutline(root);

  const hips = parts.body!.position.y;
  const legLength = -parts["shin-left"]!.position.y - parts["boot-left"]!.position.y;
  let bites = 0;
  /** Hides the parts already eaten. Those attached to them must stay, so `visible` won't do. */
  const showLeftovers = (taken: number) => {
    if (taken === bites) return;
    bites = taken;
    for (const part of Object.values(parts)) {
      const isEaten = EDIBLE.some((names, i) => i < taken && names.test(part.name));
      const pieces = [part, ...part.children.filter(({ name }) => name === "outline")];
      for (const { layers } of pieces) {
        if (isEaten) layers.disableAll();
        else layers.set(0);
      }
    }
  };

  let pose: ReturnType<typeof skierPose> | null = null;
  let flip = 0;
  let lean = 0;
  let lastHeading: number | null = null;

  return {
    root,
    update(skier: PoseInput, delta: number, target: SkierPose = skierPose(skier)) {
      showLeftovers(skier.state === "eaten" ? bitesAt(skier.eatenSeconds ?? 0) : 0);
      facing.setFromAxisAngle(UP, skier.heading);
      slopeOrientation(0, slope);
      normal.copy(UP).applyQuaternion(slope);
      standing.position.copy(normal).multiplyScalar(CLEARANCE);
      uprightOrientation(0, upright);
      standing.quaternion.copy(slope).slerp(upright, UPRIGHT).multiply(facing);

      const turned = skier.heading - (lastHeading ?? skier.heading);
      lastHeading = skier.heading;
      const turnRate = skier.state === "skiing" && delta > 0 ? turned / delta : 0;
      const targetLean = Math.min(MAX_LEAN, Math.max(-MAX_LEAN, -turnRate * LEAN));
      lean += (targetLean - lean) * (1 - Math.exp(-POSE_RATE * delta));
      standing.quaternion.multiply(leaning.setFromAxisAngle(FORWARD, lean));

      slope.multiply(facing);

      pose ??= { ...target };
      for (const key of Object.keys(target) as (keyof typeof target)[]) {
        const isTakingOff = key === "skiLift" && target.skiLift > pose.skiLift;
        const rate = skier.state === "crashed" ? CRASH_RATE : isTakingOff ? SKI_RATE : POSE_RATE;
        pose[key] += (target[key] - pose[key]) * (1 - Math.exp(-rate * delta));
      }

      // Across the slope, the uphill leg bends more, so that both skis touch the snow.
      up.copy(UP).applyQuaternion(standing.quaternion);
      side.set(1, 0, 0).applyQuaternion(standing.quaternion);
      const footOffset = parts["leg-left"]!.position.x + Math.sin(pose.legOut) * legLength;
      const step = ((1 - pose.skiLift) * footOffset * side.dot(normal)) / up.dot(normal);
      const drop = pose.crouch + Math.abs(step);

      parts.body!.rotation.set(pose.body, pose.twist, 0);
      parts.body!.position.y = hips - drop;
      parts.head!.rotation.set(pose.head, pose.look, 0);
      for (const [name, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        parts[`arm-${name}`]!.rotation.set(-pose.armForward, 0, sign * pose.armOut);
        parts[`forearm-${name}`]!.rotation.x = -pose.elbow;
        // Poles stay behind the hands, pointing at the snow.
        parts[`pole-${name}`]?.rotation.set(pose.armForward + pose.elbow + 0.4, 0, sign * 0.35);
        const leg = parts[`leg-${name}`]!;
        const knee = kneeAngle(drop - sign * step, legLength);
        leg.rotation.set(-knee, 0, sign * pose.legOut);
        const shin = parts[`shin-${name}`]!;
        shin.rotation.x = knee * 2;

        // Feet and skis go from the angle of the slope to the angle of the legs.
        const splay = sign * pose.legOut;
        lifted.copy(standing.quaternion).multiply(turnOut.setFromAxisAngle(FORWARD, splay));
        lifted.multiply(turnOut.setFromAxisAngle(UP, splay * 0.6));
        foot.copy(slope).multiply(turnOut.setFromAxisAngle(UP, -sign * pose.plough));
        foot.slerp(lifted, pose.skiLift);
        shinInverse.copy(standing.quaternion).multiply(leg.quaternion).multiply(shin.quaternion);
        parts[`boot-${name}`]!.quaternion.copy(shinInverse.invert()).multiply(foot);
        leg.position.y = hips - drop;
      }

      if (board) {
        board.position.copy(standing.position);
        board.quaternion.copy(slope).slerp(standing.quaternion, pose.skiLift);
      }

      // Flips and falls turn everything together, around the middle of the skier.
      if (skier.state === "airborne") flip = flipAngle(skier);
      else {
        // Finishes the turn the short way after a failed trick.
        if (flip > Math.PI) flip -= Math.PI * 2;
        flip *= Math.exp(-CRASH_RATE * delta);
      }
      const angle = flip - pose.fall;
      const height = skier.state === "airborne" ? FLIP_CENTRE : FLIP_CENTRE * 0.3;
      stance.rotation.x = angle;
      stance.position.set(0, height * (1 - Math.cos(angle)), -FLIP_CENTRE * Math.sin(angle));
    },
  };
}
