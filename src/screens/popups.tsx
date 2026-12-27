import { useEffect, useRef } from "react";
import type { ScoreEvent } from "../game/scoring";
import { session } from "../game/session";
import { projectToScreen } from "../render/projection";
import { ScorePopup } from "../ui";
import { type Popup, useUiStore } from "./store";

/** Height above the snow, in units: beside a tree, between the signs, over the skier's head. */
const LIFT: Record<ScoreEvent, number> = { nearMiss: 1.5, gate: 1, jump: 2.5, trick: 2.5 };

function PlacedPopup({ popup }: { popup: Popup }) {
  const removePopup = useUiStore((s) => s.removePopup);
  const element = useRef<HTMLDivElement>(null);
  const { id, points, event, x, y } = popup;

  // The points stay where they were scored, so they scroll away with the slope.
  useEffect(() => {
    let request = 0;
    const place = () => {
      const { skier } = session.view;
      const { innerWidth, innerHeight } = window;
      const position = projectToScreen(x - skier.x, y - skier.y, LIFT[event]);
      const left = innerWidth / 2 + (position.x * innerHeight) / 2;
      const top = innerHeight / 2 - (position.y * innerHeight) / 2;
      if (element.current) element.current.style.transform = `translate(${left}px, ${top}px)`;
      request = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(request);
  }, [event, x, y]);

  return (
    <div ref={element} className="popup-place">
      <ScorePopup points={points} x={0} y={0} onDone={() => removePopup(id)} />
    </div>
  );
}

export function Popups() {
  const popups = useUiStore((s) => s.popups);
  return popups.map((popup) => <PlacedPopup key={popup.id} popup={popup} />);
}
