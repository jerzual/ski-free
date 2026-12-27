import { type ReactNode, useId, useState } from "react";
import { randomSeed } from "../game/seed";
import { useGameStore } from "../game/store";
import { useUiStore } from "./store";

function Menu({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="menu-backdrop">
      <section className="menu" data-menu aria-labelledby={id}>
        <h1 id={id}>{title}</h1>
        {children}
      </section>
    </div>
  );
}

function Controls() {
  const device = useUiStore((s) => s.inputDevice);
  const [steer, jump] =
    device === "gamepad"
      ? ["Left stick", "A / Cross"]
      : ["Move the mouse around the skier", "Click"];
  return (
    <dl className="controls">
      <dt>Steer</dt>
      <dd>{steer}</dd>
      <dt>Jump</dt>
      <dd>{jump}</dd>
      <dt>Trick</dt>
      <dd>{jump}, in the air after a ramp</dd>
    </dl>
  );
}

export function TitleMenu() {
  const { seed, bestScore, start } = useGameStore();
  const [newSeed, setNewSeed] = useState(seed);
  return (
    <Menu title="Ski Free">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          start(newSeed);
        }}
      >
        <button type="submit" autoFocus>
          Start
        </button>
        <label>
          Mountain seed
          <input
            value={newSeed}
            maxLength={32}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => setNewSeed(event.target.value)}
          />
        </label>
      </form>
      <p>Score with gates, ramps and close calls. Bore the yeti, and it will come for you.</p>
      <Controls />
      {bestScore > 0 && <p>Best score: {bestScore}</p>}
    </Menu>
  );
}

export function PauseMenu() {
  const { resume, start, quit } = useGameStore();
  return (
    <Menu title="Paused">
      <button type="button" autoFocus onClick={resume}>
        Resume
      </button>
      <button type="button" onClick={() => start()}>
        Restart
      </button>
      <button type="button" onClick={quit}>
        Quit
      </button>
      <Controls />
    </Menu>
  );
}

export function GameOverMenu() {
  const { score, bestScore, isNewBest, distance, seed, start, quit } = useGameStore();
  return (
    <Menu title="Eaten!">
      <p className="final-score">{score}</p>
      <p>{isNewBest ? "New best score!" : `Best score: ${bestScore}`}</p>
      <p>
        {distance} m on mountain <code>{seed}</code>
      </p>
      <button type="button" autoFocus onClick={() => start()}>
        Retry this mountain
      </button>
      <button type="button" onClick={() => start(randomSeed())}>
        New mountain
      </button>
      <button type="button" onClick={quit}>
        Main menu
      </button>
    </Menu>
  );
}
