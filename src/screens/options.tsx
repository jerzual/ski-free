import { useEffect, useRef } from "react";
import { audio } from "../audio/game-audio";
import type { PlayerLevels } from "../audio/mixer";
import { useAudioStore } from "../audio/store";
import { Backdrop, Button, Card, Slider } from "../ui";
import { useUiStore } from "./store";

const LEVELS: { name: keyof PlayerLevels; label: string }[] = [
  { name: "global", label: "Global" },
  { name: "music", label: "Music" },
  { name: "effects", label: "Effects" },
];

export function OptionsMenu() {
  const { levels, setLevel } = useAudioStore();
  const setOptionsOpen = useUiStore((s) => s.setOptionsOpen);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => menu.current?.querySelector("input")?.focus(), []);
  return (
    <Backdrop shapes={false} data-menu>
      <Card title="Options" titleLevel="h1" className="menu">
        <div ref={menu} className="levels">
          {LEVELS.map(({ name, label }) => (
            <Slider
              key={name}
              label={label}
              value={levels[name]}
              onChange={(level) => {
                setLevel(name, level);
                // The music can already be heard.
                if (name !== "music") audio.playCue({ type: "focus" });
              }}
            />
          ))}
        </div>
        <Button color="pink" onClick={() => setOptionsOpen(false)}>
          Back
        </Button>
      </Card>
    </Backdrop>
  );
}
