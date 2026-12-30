import { type ReactNode, useState } from "react";
import { config } from "../../../game/config";
import { Button, Card } from "../../../ui";
import { modelNames } from "../load-model";
import { isOutlined } from "../model-material";
import { palette } from "../../palette";
import "./demo.css";
import { isNpc, type NpcAction, type SkierAction, Viewer, type YetiAction } from "./viewer";

/** `tree-small-2` is a variant of `tree-small`. */
const families = new Map<string, string[]>();
for (const name of modelNames) {
  const family = name.replace(/-\d+$/, "");
  families.set(family, [...(families.get(family) ?? []), name]);
}

const ACTIONS: SkierAction[] = ["ski", "tuck", "jump", "trick", "crash"];
const YETI_ACTIONS: YetiAction[] = ["run", "eat"];
const NPC_ACTIONS: NpcAction[] = ["move", "react"];
const { outfits } = palette;
const OUTFIT_NUMBERS = outfits.map((_, i) => `${i + 1}`);
const CLOSE = 11;
const { cameraDistance } = config.framing;

function Choice<Value extends string>({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: readonly Value[];
  value: Value;
  onChange(value: Value): void;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="models-choice">
        {values.map((option) => (
          <Button
            key={option}
            size="small"
            color={option === value ? "yellow" : "paper"}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange(checked: boolean): void;
  children: ReactNode;
}) {
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  );
}

export function Demo() {
  const [family, setFamily] = useState("skier");
  const variants = families.get(family) ?? [];
  const [variant, setVariant] = useState("skier");
  const [degrees, setDegrees] = useState(0);
  const [action, setAction] = useState<SkierAction>("ski");
  const [yetiAction, setYetiAction] = useState<YetiAction>("run");
  const [npcAction, setNpcAction] = useState<NpcAction>("move");
  const [outfit, setOutfit] = useState("1");
  const [hasOutline, setOutline] = useState(true);
  const [hasSnow, setSnow] = useState(true);
  const [distance, setDistance] = useState(CLOSE);
  const [cameraKey, setCameraKey] = useState(0);

  // Skiers never look uphill.
  const limit = family === "skier" ? 90 : 180;

  return (
    <main className="models">
      <Viewer
        model={variant}
        angle={(degrees * Math.PI) / 180}
        action={action}
        yetiAction={yetiAction}
        npcAction={npcAction}
        look={(Number(outfit) - 0.5) / outfits.length}
        hasOutline={hasOutline}
        hasSnow={hasSnow}
        distance={distance}
        cameraKey={cameraKey}
      />
      <Card title="3D models" titleLevel="h1" className="models-panel">
        <Choice
          label="Model"
          values={[...families.keys()]}
          value={family}
          onChange={(name) => {
            setFamily(name);
            setVariant(families.get(name)![0]!);
            setOutline(isOutlined(name));
            setDegrees(0);
          }}
        />
        {variants.length > 1 && (
          <Choice
            label="Variant"
            values={variants.map((name) => name.slice(family.length + 1))}
            value={variant.slice(family.length + 1)}
            onChange={(number) => setVariant(`${family}-${number}`)}
          />
        )}
        {family === "skier" && (
          <Choice<SkierAction>
            label="Action"
            values={ACTIONS}
            value={action}
            onChange={setAction}
          />
        )}
        {family === "yeti" && (
          <Choice<YetiAction>
            label="Action"
            values={YETI_ACTIONS}
            value={yetiAction}
            onChange={setYetiAction}
          />
        )}
        {isNpc(family) && (
          <Choice<NpcAction>
            label="Action"
            values={NPC_ACTIONS}
            value={npcAction}
            onChange={setNpcAction}
          />
        )}
        {(family === "beginner" || family === "snowboarder") && (
          <Choice label="Colour" values={OUTFIT_NUMBERS} value={outfit} onChange={setOutfit} />
        )}
        <label>
          Orientation: {degrees}°
          <input
            type="range"
            min={-limit}
            max={limit}
            value={degrees}
            onChange={(event) => setDegrees(event.target.valueAsNumber)}
          />
        </label>
        <div className="models-choice">
          <Toggle checked={hasOutline} onChange={setOutline}>
            Outline
          </Toggle>
          <Toggle checked={hasSnow} onChange={setSnow}>
            Snow
          </Toggle>
          <Toggle
            checked={distance === cameraDistance}
            onChange={(isFar) => setDistance(isFar ? cameraDistance : CLOSE)}
          >
            Size in the game
          </Toggle>
        </div>
        <Button size="small" onClick={() => setCameraKey(cameraKey + 1)}>
          Reset camera
        </Button>
        <small>
          Drag to look around, scroll to zoom. The camera starts at the angle of the game.
        </small>
      </Card>
    </main>
  );
}
