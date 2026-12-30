import { useGameStore } from "../game/store";
import { AlertBanner, Button, OutlinedText, ScorePanel, YetiMeter } from "../ui";
import { Popups } from "./popups";
import { useUiStore } from "./store";

export function Hud() {
  const { score, multiplier, distance, hunger, isChased, hasMetYeti, phase, pause } =
    useGameStore();
  const { hasEscaped, setEscaped } = useUiStore();
  const isPaused = phase === "paused";
  return (
    <div className="hud" data-paused={isPaused || undefined} inert={isPaused}>
      <Popups />
      <div className="hud-left">
        <ScorePanel score={score} multiplier={multiplier} distance={distance} />
        {/* Under the score: the yeti comes from the top centre, which must stay visible. */}
        {hasMetYeti && isChased && <AlertBanner>The yeti is coming!</AlertBanner>}
        {hasMetYeti && !isChased && hasEscaped && (
          <p role="status" className="escaped" onAnimationEnd={() => setEscaped(false)}>
            <OutlinedText size="small" color="turquoise">
              You lost the yeti!
            </OutlinedText>
          </p>
        )}
      </div>
      <div className="hud-right">
        {hasMetYeti && <YetiMeter value={hunger} />}
        <Button size="small" onClick={pause}>
          Pause
        </Button>
      </div>
    </div>
  );
}
