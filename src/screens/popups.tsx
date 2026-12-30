import { useEffect, useRef } from "react";
import { isBarking } from "../game/npcs";
import type { ScoreEvent } from "../game/scoring";
import { session } from "../game/session";
import { projectToScreen } from "../render/projection";
import { OutlinedText, ScorePopup } from "../ui";
import { type Popup, useUiStore } from "./store";

/** Height above the snow, in units: beside a tree, between the signs, over the skier's head. */
const LIFT: Record<ScoreEvent, number> = { nearMiss: 1.5, hop: 1, gate: 1, jump: 2.5, trick: 2.5 };

const REASONS: Record<ScoreEvent, string> = {
  nearMiss: "Close one!",
  hop: "Hop!",
  gate: "Gate!",
  jump: "Air time!",
  trick: "Sick trick!",
};

/** Moves an element to a place on the slope, which is relative to the skier. */
function placeOnSlope(element: HTMLElement, dx: number, dy: number, lift: number): void {
  const { innerWidth, innerHeight } = window;
  const position = projectToScreen(dx, dy, lift);
  const left = innerWidth / 2 + (position.x * innerHeight) / 2;
  const top = innerHeight / 2 - (position.y * innerHeight) / 2;
  element.style.transform = `translate(${left}px, ${top}px)`;
}

function PlacedPopup({ popup }: { popup: Popup }) {
  const removePopup = useUiStore((s) => s.removePopup);
  const element = useRef<HTMLDivElement>(null);
  const { id, points, event, x, y } = popup;

  // The points stay where they were scored, so they scroll away with the slope.
  useEffect(() => {
    let request = 0;
    const place = () => {
      const { skier } = session.view;
      if (element.current) {
        placeOnSlope(element.current, x - skier.x, y - skier.y, LIFT[event]);
      }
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

/** Why the points were scored. Stays next to the skier, and leaves with the points. */
function Reasons({ popups, side }: { popups: Popup[]; side: Popup["side"] }) {
  return (
    <div className="reasons" data-side={side}>
      {popups
        .filter((popup) => popup.side === side)
        .map(({ id, event }) => (
          <OutlinedText key={id} size="small" color="paper" className="reason">
            {REASONS[event]}
          </OutlinedText>
        ))}
    </div>
  );
}

/** Over the head of whoever makes the noise. */
function ShoutText() {
  const { shout, setShout } = useUiStore();
  if (!shout) return null;
  return (
    <div
      key={shout.id}
      className="shout"
      data-tall={shout.text === "Burp!" || undefined}
      onAnimationEnd={() => setShout(null)}
    >
      <OutlinedText size="medium" color="yellow">
        {shout.text}
      </OutlinedText>
    </div>
  );
}

const DOG_LIFT = 1.3;

/** Over the dog, for as long as it barks. */
function Woof() {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let request = 0;
    const place = () => {
      const { run, view } = session;
      const dog = run.npcs.find((npc) => isBarking(npc, run.skier));
      if (element.current) {
        element.current.hidden = !dog;
        if (dog) {
          placeOnSlope(element.current, dog.x - view.skier.x, dog.y - view.skier.y, DOG_LIFT);
        }
      }
      request = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(request);
  }, []);
  return (
    <div ref={element} className="popup-place" hidden>
      <div className="woof">
        <OutlinedText size="small" color="paper">
          Woof!
        </OutlinedText>
      </div>
    </div>
  );
}

export function Popups() {
  const popups = useUiStore((s) => s.popups);
  return (
    <>
      {popups.map((popup) => (
        <PlacedPopup key={popup.id} popup={popup} />
      ))}
      <ShoutText />
      <Woof />
      <Reasons popups={popups} side="left" />
      <Reasons popups={popups} side="right" />
    </>
  );
}
