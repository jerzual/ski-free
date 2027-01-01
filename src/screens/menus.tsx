import { useAudioStore } from "../audio/store";
import type { InputDevice } from "../game/input/steering";
import { randomSeed } from "../game/seed";
import { useGameStore } from "../game/store";
import {
  Backdrop,
  Burst,
  Button,
  Card,
  type ControlHint,
  ControlHints,
  Logo,
  TextField,
  YetiFace,
} from "../ui";
import { ShareButton } from "./share-button";
import { useUiStore } from "./store";

const HINTS: Record<InputDevice, ControlHint[]> = {
  mouse: [
    { icon: "mouse-move", action: "Steer", input: "Move the mouse around the skier" },
    { icon: "mouse-click", action: "Jump", input: "Click" },
    { icon: "mouse-click", action: "Trick", input: "Click in the air, after a ramp" },
  ],
  gamepad: [
    { icon: "stick", action: "Steer", input: "Left stick" },
    { icon: "pad-button", action: "Jump", input: "A / Cross" },
    { icon: "pad-button", action: "Trick", input: "A / Cross in the air, after a ramp" },
  ],
};

function Controls() {
  return <ControlHints hints={HINTS[useUiStore((s) => s.inputDevice)]} />;
}

function OptionsButton() {
  const setOptionsOpen = useUiStore((s) => s.setOptionsOpen);
  return <Button onClick={() => setOptionsOpen(true)}>Options</Button>;
}

/** Browsers may not accept a gamepad button as a permission to play sound. */
function SoundHint() {
  const usesGamepad = useUiStore((s) => s.inputDevice === "gamepad");
  const isUnlocked = useAudioStore((s) => s.isUnlocked);
  return usesGamepad && !isUnlocked && <p>Click once for sound.</p>;
}

export function TitleMenu() {
  const { seed, bestScore, hasMetYeti, start } = useGameStore();
  const { seedDraft, setSeedDraft } = useUiStore();
  const newSeed = seedDraft ?? seed;
  return (
    <Backdrop data-menu>
      <Logo text="SkiFree 3D" />
      <Card color="yellow" pattern="squiggle" className="menu">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            start(newSeed);
            setSeedDraft(null);
          }}
        >
          <Button type="submit" color="pink" size="large" autoFocus>
            Start
          </Button>
          <TextField
            label="Mountain seed"
            value={newSeed}
            maxLength={32}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => setSeedDraft(event.target.value)}
          />
        </form>
        <OptionsButton />
        <p>
          Score with gates, ramps and close calls.
          {hasMetYeti && " Bore the yeti, and it will come for you."}
        </p>
        <Controls />
        <SoundHint />
        {bestScore > 0 && (
          <Burst color="turquoise" className="menu-sticker menu-best">
            Best
            <br />
            {bestScore}
          </Burst>
        )}
      </Card>
    </Backdrop>
  );
}

export function PauseMenu() {
  const { resume, start, quit } = useGameStore();
  return (
    <Backdrop shapes={false} data-menu>
      <Card title="Paused" titleLevel="h1" className="menu">
        <Button color="pink" autoFocus onClick={resume}>
          Resume
        </Button>
        <Button onClick={() => start()}>Restart</Button>
        <OptionsButton />
        <Button onClick={quit}>Quit</Button>
        <Controls />
      </Card>
    </Backdrop>
  );
}

export function GameOverMenu() {
  const { score, bestScore, isNewBest, distance, seed, start, quit } = useGameStore();
  return (
    <Backdrop data-menu>
      <Card title="Eaten!" titleLevel="h1" color="pink" pattern="zigzag" className="menu game-over">
        <YetiFace anger={1} className="game-over-yeti" />
        <p className="final-score">{score}</p>
        {!isNewBest && <p>Best score: {bestScore}</p>}
        <p>
          {distance} m on mountain “{seed}”
        </p>
        <Button color="pink" autoFocus onClick={() => start()}>
          Retry this mountain
        </Button>
        <Button color="turquoise" onClick={() => start(randomSeed())}>
          New mountain
        </Button>
        <ShareButton score={score} />
        <Button onClick={quit}>Main menu</Button>
        {isNewBest && <Burst className="menu-sticker">New best!</Burst>}
      </Card>
    </Backdrop>
  );
}
