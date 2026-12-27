import { useGameStore } from "../game/store";
import { useUiStore } from "./store";

function Popups() {
  const popups = useUiStore((s) => s.popups);
  const removePopup = useUiStore((s) => s.removePopup);
  return (
    <div className="popups" aria-live="polite">
      {popups.map(({ id, text }) => (
        <p key={id} onAnimationEnd={() => removePopup(id)}>
          {text}
        </p>
      ))}
    </div>
  );
}

export function Hud() {
  const { score, multiplier, distance, hunger, isChased, pause } = useGameStore();
  return (
    <div className="hud">
      <div className="hud-score">
        <strong>{score}</strong>
        {multiplier > 1 && <span className="multiplier">×{multiplier}</span>}
        <div>{distance} m</div>
      </div>
      <div className="hud-side">
        <button type="button" onClick={pause}>
          Pause
        </button>
        <label className="hunger">
          Yeti hunger
          <meter value={hunger} low={0.4} high={0.75} optimum={0} />
        </label>
      </div>
      {isChased && (
        <p className="warning" role="alert">
          The yeti is coming!
        </p>
      )}
      <Popups />
    </div>
  );
}
