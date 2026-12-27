import { useGameStore } from "../game/store";
import { Hud } from "./hud";
import { GameOverMenu, PauseMenu, TitleMenu } from "./menus";
import "./ui.css";

export function Ui() {
  const phase = useGameStore((s) => s.phase);
  return (
    <div className="ui">
      {phase === "menu" && <TitleMenu />}
      {(phase === "playing" || phase === "paused") && <Hud />}
      {phase === "paused" && <PauseMenu />}
      {phase === "gameover" && <GameOverMenu />}
    </div>
  );
}
