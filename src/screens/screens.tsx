import { useGameStore } from "../game/store";
import { Hud } from "./hud";
import { GameOverMenu, PauseMenu, TitleMenu } from "./menus";
import { OptionsMenu } from "./options";
import { useUiStore } from "./store";
import "./screens.css";

/** Everything drawn over the game: the UI kit, connected to the game. */
export function Screens() {
  const phase = useGameStore((s) => s.phase);
  const usesGamepad = useUiStore((s) => s.inputDevice === "gamepad");
  const hasOptions = phase === "menu" || phase === "paused";
  const isOptionsOpen = useUiStore((s) => s.isOptionsOpen) && hasOptions;
  return (
    <div className="screens" data-show-focus={usesGamepad || undefined}>
      {(phase === "playing" || phase === "paused") && <Hud />}
      {phase === "menu" && !isOptionsOpen && <TitleMenu />}
      {phase === "paused" && !isOptionsOpen && <PauseMenu />}
      {isOptionsOpen && <OptionsMenu />}
      {phase === "gameover" && <GameOverMenu />}
    </div>
  );
}
