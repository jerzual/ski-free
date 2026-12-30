import { type ReactNode, useState } from "react";
import {
  AlertBanner,
  Backdrop,
  Burst,
  Button,
  Card,
  type ControlHint,
  ControlHints,
  Logo,
  OutlinedText,
  ScorePanel,
  ScorePopup,
  Slider,
  TextField,
  YetiFace,
  YetiMeter,
} from "..";
import "./demo.css";

const MOUSE: ControlHint[] = [
  { icon: "mouse-move", action: "Steer", input: "Move the mouse around the skier" },
  { icon: "mouse-click", action: "Jump", input: "Click, and again in the air for a trick" },
];
const GAMEPAD: ControlHint[] = [
  { icon: "stick", action: "Steer", input: "Left stick" },
  { icon: "pad-button", action: "Jump", input: "A / Cross, and again in the air for a trick" },
];
const POINTS = [10, 25, 50, 100, 200, 500];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="demo-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Stand-in for the game view, to judge the UI over snow. */
function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title}>
      <div className="demo-screen">{children}</div>
    </Section>
  );
}

function PopupDemo() {
  const [popups, setPopups] = useState<{ id: number; x: number; y: number }[]>([]);
  const [next, setNext] = useState(0);
  return (
    <div
      className="demo-popups"
      onPointerDown={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const popup = { id: next, x: event.clientX - box.left, y: event.clientY - box.top };
        setPopups((all) => [...all, popup]);
        setNext(next + 1);
      }}
    >
      {popups.map(({ id, x, y }) => (
        <ScorePopup
          key={id}
          points={POINTS[id % POINTS.length]!}
          x={x}
          y={y}
          onDone={() => setPopups((all) => all.filter((other) => other.id !== id))}
        />
      ))}
    </div>
  );
}

function HudDemo({ hunger, multiplier }: { hunger: number; multiplier: number }) {
  return (
    <>
      <div className="demo-hud-left">
        <ScorePanel score={1250} multiplier={multiplier} distance={842} />
        {hunger >= 1 && <AlertBanner>The yeti is coming!</AlertBanner>}
      </div>
      <div className="demo-hud-right">
        <YetiMeter value={hunger} />
        <Button size="small">Pause</Button>
      </div>
    </>
  );
}

export function Demo() {
  const [volume, setVolume] = useState(70);
  const [hunger, setHunger] = useState(0.5);
  const [multiplier, setMultiplier] = useState(3);
  return (
    <main className="demo">
      <Logo text="UI kit" />

      <Section title="Colours and patterns">
        <div className="demo-row">
          {["pink", "turquoise", "yellow", "purple", "red", "ink", "paper"].map((name) => (
            <div key={name} className="demo-swatch" style={{ background: `var(--ui-${name})` }}>
              <span>{name}</span>
            </div>
          ))}
          {["dots", "stripes", "zigzag", "squiggle"].map((name) => (
            <div
              key={name}
              className="demo-swatch"
              style={{ background: `var(--ui-${name}), var(--ui-paper)` }}
            >
              <span>{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Buttons">
        <p>Press Tab to see the focus style, which gamepad players will rely on.</p>
        <div className="demo-row">
          <Button color="pink" size="large">
            Large
          </Button>
          <Button color="turquoise">Medium</Button>
          <Button color="yellow">Medium</Button>
          <Button>Medium</Button>
          <Button size="small">Small</Button>
          <Button color="pink" disabled>
            Disabled
          </Button>
        </div>
      </Section>

      <Section title="Cards">
        <div className="demo-cards">
          <Card title="Turquoise" titleLevel="h3">
            Dots, the default.
          </Card>
          <Card title="Pink" titleLevel="h3" color="pink" pattern="zigzag">
            With zigzags.
          </Card>
          <Card title="Yellow" titleLevel="h3" color="yellow" pattern="squiggle">
            With squiggles.
          </Card>
          <Card color="purple" pattern="stripes">
            Stripes, without a title.
          </Card>
        </div>
      </Section>

      <Section title="Field and control hints">
        <div className="demo-cards">
          <Card>
            <TextField label="Mountain seed" defaultValue="yeti" hint="Same seed, same slope." />
            <Slider label="Music" value={volume} onChange={setVolume} />
          </Card>
          <Card color="yellow" pattern="stripes">
            <ControlHints hints={MOUSE} />
          </Card>
          <Card color="pink" pattern="squiggle">
            <ControlHints hints={GAMEPAD} />
          </Card>
        </div>
      </Section>

      <Section title="Stickers and warning">
        <div className="demo-row">
          <Burst>New best!</Burst>
          <Burst color="pink">Ouch!</Burst>
          <Burst color="turquoise">
            Best
            <br />
            7,410
          </Burst>
          <AlertBanner>The yeti is coming!</AlertBanner>
        </div>
      </Section>

      <Section title="Outlined text and score popups">
        <div className="demo-row">
          <OutlinedText size="small" color="turquoise">
            +10
          </OutlinedText>
          <OutlinedText>+25</OutlinedText>
          <OutlinedText>+50</OutlinedText>
          <OutlinedText size="large" color="pink">
            +200
          </OutlinedText>
          <OutlinedText size="large" color="paper">
            ×5
          </OutlinedText>
        </div>
        <p>Click anywhere on the snow: the points pop up right there.</p>
        <PopupDemo />
      </Section>

      <Section title="Score and yeti">
        <div className="demo-row">
          <label className="demo-slider">
            Hunger
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={hunger}
              onChange={(event) => setHunger(event.target.valueAsNumber)}
            />
          </label>
          <label className="demo-slider">
            Multiplier
            <input
              type="range"
              min="1"
              max="5"
              value={multiplier}
              onChange={(event) => setMultiplier(event.target.valueAsNumber)}
            />
          </label>
          {[0, 0.5, 1].map((anger) => (
            <YetiFace key={anger} anger={anger} className="demo-face" />
          ))}
        </div>
        <p>The sliders drive the HUD below. The warning shows at full hunger.</p>
      </Section>

      <Screen title="In context: HUD">
        <HudDemo hunger={hunger} multiplier={multiplier} />
      </Screen>

      <Screen title="In context: title">
        <Backdrop>
          <Logo text="SkiFree 3D" />
          <Card color="yellow" pattern="squiggle" className="demo-menu">
            <Button color="pink" size="large">
              Start
            </Button>
            <TextField label="Mountain seed" defaultValue="yeti" />
            <ControlHints hints={MOUSE} />
          </Card>
        </Backdrop>
      </Screen>

      <Screen title="In context: pause">
        <HudDemo hunger={hunger} multiplier={multiplier} />
        <Backdrop shapes={false}>
          <Card title="Paused" titleLevel="h3" className="demo-menu">
            <Button color="pink">Resume</Button>
            <Button>Restart</Button>
            <Button>Quit</Button>
            <ControlHints hints={GAMEPAD} />
          </Card>
        </Backdrop>
      </Screen>

      <Screen title="In context: game over">
        <Backdrop>
          <Card
            title="Eaten!"
            titleLevel="h3"
            color="pink"
            pattern="zigzag"
            className="demo-menu demo-game-over"
          >
            <YetiFace anger={1} className="demo-face" />
            <p className="demo-final-score">7,410</p>
            <p>842 m on mountain “yeti”</p>
            <Button color="pink">Retry this mountain</Button>
            <Button color="turquoise">New mountain</Button>
            <Button>Main menu</Button>
            <Burst className="demo-new-best">New best!</Burst>
          </Card>
        </Backdrop>
      </Screen>
    </main>
  );
}
