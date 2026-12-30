import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useLayoutEffect, useRef } from "react";
import { Color, DoubleSide, Group, type Object3D } from "three/webgpu";
import { config } from "../../../game/config";
import type { NpcKind } from "../../../game/npcs";
import { Lights } from "../../lights";
import { palette } from "../../palette";
import { CAMERA_ELEVATION, SLOPE } from "../../projection";
import { createRenderer } from "../../renderer";
import { createToonMaterial } from "../../toon-material";
import { loadModel } from "../load-model";
import { addOutline } from "../model-material";
import { holdSkier, placeHat } from "../meal";
import { loadNpcRig, type NpcRig } from "../npc-rig";
import type { PoseInput } from "../skier-pose";
import { createSkierRig } from "../skier-rig";
import { heldAt } from "../yeti-pose";
import { createYetiRig } from "../yeti-rig";

export type SkierAction = "ski" | "tuck" | "jump" | "trick" | "crash";
export type YetiAction = "run" | "eat";
export type NpcAction = "move" | "react";

export interface ViewerProps {
  model: string;
  /** In radians. */
  angle: number;
  action: SkierAction;
  yetiAction: YetiAction;
  npcAction: NpcAction;
  /** Colour of the clothes, from 0 to 1. */
  look: number;
  hasOutline: boolean;
  hasSnow: boolean;
  /** Distance of the camera, in units. */
  distance: number;
  /** Changes to put the camera back where it is in the game. */
  cameraKey: number;
}

const { eatSeconds } = config.yeti;
const ground = createToonMaterial(palette.snow);
ground.side = DoubleSide;

const { maxSpeed, tuckExtraSpeed, trickSeconds, crashSeconds, crashSpeedKept, slideBraking } =
  config.skier;

function skierState(action: SkierAction, heading: number, seconds: number): PoseInput {
  const skier: PoseInput = { state: "skiing", heading, speed: 0, trickSeconds: 0, crashSeconds: 0 };
  if (action === "tuck") return { ...skier, heading: 0, speed: maxSpeed + tuckExtraSpeed };
  if (action === "jump") return { ...skier, state: "airborne" };
  if (action === "crash") {
    // Falls, slides and gets up, then skis for a second.
    const time = seconds % (crashSeconds + 1);
    if (time > crashSeconds) return skier;
    const speed = Math.max(0, maxSpeed * crashSpeedKept - slideBraking * time);
    return { ...skier, state: "crashed", speed, crashSeconds: crashSeconds - time };
  }
  // One flip, then a pause.
  const time = seconds % (trickSeconds * 2);
  if (action === "trick") {
    return { ...skier, state: "airborne", trickSeconds: Math.max(0, trickSeconds - time) };
  }
  return skier;
}

// Outside of the components: these change the model, so they must run only once.
const skierLoading = loadModel("skier").then(createSkierRig);

const scenery = new Map<string, Promise<Group>>();
function loadScenery(name: string) {
  let loading = scenery.get(name);
  if (!loading) {
    loading = loadModel(name).then(({ root }) => {
      addOutline(root);
      return new Group().add(root);
    });
    scenery.set(name, loading);
  }
  return loading;
}

/** Models are used again after being hidden, which `<primitive>` doesn't support. */
function Show({ object }: { object: Object3D }) {
  const parent = useRef<Group>(null);
  useLayoutEffect(() => {
    parent.current?.add(object);
    return () => void object.removeFromParent();
  }, [object]);
  return <group ref={parent} />;
}

function showOutline(root: Object3D, isVisible: boolean) {
  root.traverse((object) => {
    if (object.name === "outline") object.visible = isVisible;
  });
}

function Skier({ angle, action, hasOutline }: ViewerProps) {
  const rig = use(skierLoading);
  useFrame(({ clock }, delta) => {
    rig.update(skierState(action, angle, clock.elapsedTime), delta);
    showOutline(rig.root, hasOutline);
  });
  return <Show object={rig.root} />;
}

const yetiLoading = Promise.all([
  loadModel("yeti").then(createYetiRig),
  loadModel("hat").then(({ root }) => {
    addOutline(root);
    return new Group().add(root);
  }),
]);

/** With the skier, for the meal. */
function YetiAndSkier({ angle, yetiAction, hasOutline }: ViewerProps) {
  const [yeti, hat] = use(yetiLoading);
  const skier = use(skierLoading);
  useFrame(({ clock }, delta) => {
    const isEating = yetiAction === "eat";
    // A pause between two meals.
    const seconds = isEating ? clock.elapsedTime % (eatSeconds + 1) : clock.elapsedTime;
    yeti.update({ state: isEating ? "eating" : "chasing", seconds }, angle, delta);
    skier.root.visible = isEating;
    hat.visible = false;
    if (isEating) {
      skier.update({ ...skierState("ski", 0, 0), state: "eaten", eatenSeconds: seconds }, delta);
      placeOnGround(skier.root);
      holdSkier(skier.root, heldAt(seconds));
      placeHat(hat, seconds);
    }
    for (const root of [yeti.root, skier.root, hat]) showOutline(root, hasOutline);
  });
  // The skier is also shown alone: put them back on the ground.
  useEffect(
    () => () => {
      placeOnGround(skier.root);
      skier.root.visible = true;
    },
    [skier],
  );
  return (
    <>
      <Show object={yeti.root} />
      <Show object={skier.root} />
      <Show object={hat} />
    </>
  );
}

const npcs = new Map<NpcKind, Promise<NpcRig>>();
function loadNpc(kind: NpcKind) {
  const loading = npcs.get(kind) ?? loadNpcRig(kind);
  npcs.set(kind, loading);
  return loading;
}

export const isNpc = (model: string): model is NpcKind =>
  model === "beginner" || model === "snowboarder" || model === "dog";

function OtherCharacter({
  kind,
  angle,
  npcAction,
  look,
  hasOutline,
}: ViewerProps & { kind: NpcKind }) {
  const rig = use(loadNpc(kind));
  useEffect(() => rig.setLook(look), [rig, look]);
  useFrame(({ clock }, delta) => {
    // They react for a moment, then go on for a second.
    const { tumbleSeconds } = config.npcs[kind];
    const left = tumbleSeconds - (clock.elapsedTime % (tumbleSeconds + 1));
    const isReacting = npcAction === "react" && left > 0;
    const state = isReacting ? "tumbling" : "riding";
    const npc = { state, heading: angle, tumbleSeconds: left, isBarking: isReacting } as const;
    rig.update(npc, clock.elapsedTime, delta);
    showOutline(rig.root, hasOutline);
  });
  return <Show object={rig.root} />;
}

function placeOnGround(object: Object3D) {
  object.position.set(0, 0, 0);
  object.rotation.set(0, 0, 0);
  object.scale.setScalar(1);
}

function Scenery({ model: name, angle, hasOutline }: ViewerProps) {
  const root = use(loadScenery(name));
  useFrame(() => showOutline(root, hasOutline));
  return (
    <group rotation-y={angle}>
      <Show object={root} />
    </group>
  );
}

function Camera({ distance, cameraKey }: ViewerProps) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(
      0,
      1 + Math.sin(CAMERA_ELEVATION) * distance,
      Math.cos(CAMERA_ELEVATION) * distance,
    );
    camera.lookAt(0, 1, 0);
  }, [camera, distance, cameraKey]);
  return <OrbitControls key={`${distance} ${cameraKey}`} target={[0, 1, 0]} />;
}

/** One model, with the renderer, lights and materials of the game. */
export function Viewer(props: ViewerProps) {
  return (
    <Canvas flat gl={createRenderer} camera={{ fov: config.framing.cameraFovDegrees }}>
      <primitive attach="background" object={new Color(palette.ranges[0].lit)} />
      <Lights />
      <Camera {...props} />
      {props.hasSnow && (
        <mesh rotation-x={SLOPE - Math.PI / 2} material={ground}>
          <planeGeometry args={[7, 7]} />
        </mesh>
      )}
      <Suspense fallback={null}>
        {props.model === "skier" && <Skier {...props} />}
        {props.model === "yeti" && <YetiAndSkier {...props} />}
        {isNpc(props.model) && <OtherCharacter key={props.model} {...props} kind={props.model} />}
        {props.model !== "skier" && props.model !== "yeti" && !isNpc(props.model) && (
          <Scenery key={props.model} {...props} />
        )}
      </Suspense>
    </Canvas>
  );
}
