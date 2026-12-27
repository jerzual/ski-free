import { useGameStore } from "../game/store";
import { Hud } from "./hud";
import { GameOverMenu, PauseMenu, TitleMenu } from "./menus";
import { useUiStore } from "./store";
import "./screens.css";

/** Everything drawn over the game: the UI kit, connected to the game. */
export function Screens() {
  const phase = useGameStore((s) => s.phase);
  const usesGamepad = useUiStore((s) => s.inputDevice === "gamepad");
  return (
    <div className="screens" data-show-focus={usesGamepad || undefined}>
      {(phase === "playing" || phase === "paused") && <Hud />}
      {phase === "menu" && <TitleMenu />}
      {phase === "paused" && <PauseMenu />}
      {phase === "gameover" && <GameOverMenu />}
    </div>
  );
}
