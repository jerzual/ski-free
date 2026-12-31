import { type SubmitEvent, useEffect, useMemo, useRef, useState } from "react";
import { config } from "../../game/config";
import { initialSeed, normalizeSeed, randomSeed } from "../../game/seed";
import { Button, Slider, TextField } from "../../ui";
import { type Cue, scoreNote, SILENT_SKIS, type SkiingSound } from "../cues";
import { direct, type Situation } from "../director";
import { createAudioEngine, preloadAudio } from "../engine";
import { createSong, FORM, type Song, sectionKind } from "../song";
import { noteName } from "../theory";
import { DRUMS, type Layer, LAYERS, type Note, type Section, STEPS_PER_BAR } from "../track";
import "./demo.css";

const engine = createAudioEngine();
preloadAudio();

const RUN: Situation = {
  phase: "playing",
  skier: { state: "skiing", launchedBy: "jump", crashSeconds: 0, x: 0, y: 0 },
  yeti: { state: "away", x: 0, y: 0 },
  multiplier: 1,
  hunger: 0,
  hasMetYeti: true,
  isOptionsOpen: false,
};
/** Everything the music reacts to. */
const SITUATIONS = {
  run: RUN,
  "combo ×3": { ...RUN, multiplier: 3 },
  chase: { ...RUN, yeti: { state: "chasing", x: 0, y: 0 } },
  hungry: { ...RUN, hunger: 1 },
  "in the air": { ...RUN, skier: { ...RUN.skier, state: "airborne", launchedBy: "ramp" } },
  crashed: { ...RUN, skier: { ...RUN.skier, state: "crashed", crashSeconds: 1.2 } },
  paused: { ...RUN, phase: "paused" },
  title: { ...RUN, phase: "menu" },
  "game over": { ...RUN, phase: "gameover" },
} satisfies Record<string, Situation>;
type SituationName = keyof typeof SITUATIONS;
const SITUATION_NAMES = Object.keys(SITUATIONS) as SituationName[];

const CUES: Record<string, Cue> = {
  jump: { type: "launch", cause: "jump" },
  ramp: { type: "launch", cause: "ramp" },
  bump: { type: "launch", cause: "bump" },
  landing: { type: "land", cause: "ramp" },
  trick: { type: "trick" },
  crash: { type: "crash" },
  "yeti comes": { type: "roar", isFar: true, pan: -0.3 },
  "yeti leaves": { type: "groan" },
  roar: { type: "roar", isFar: false, pan: 0 },
  bite: { type: "bite", index: 0 },
  "last bite": { type: "bite", index: 3 },
  burp: { type: "burp" },
  bark: { type: "bark", pan: 0.5 },
  focus: { type: "focus" },
  press: { type: "press" },
};
const SKIS: Record<string, SkiingSound> = {
  "no skis": SILENT_SKIS,
  gliding: { glide: 1, edge: 0 },
  turning: { glide: 0.8, edge: 0.8 },
};

const MAX_HISTORY = 10;
const STEPS = Array.from({ length: STEPS_PER_BAR }, (_, step) => step);
const ROWS = [...DRUMS, "bass", "stab", "hoover"] as const;

const rowOf = (note: Note) => (note.layer === "drums" ? note.drum : note.layer);

function symbolOf(note: Note): string {
  if (note.layer === "bass" || note.layer === "hoover") return noteName(note.midi);
  if (note.layer !== "drums") return "X";
  if (note.isReversed) return "<";
  if (note.pitch > 0) return `+${note.pitch}`;
  return note.velocity > 0.5 ? "X" : "x";
}

function Bar({ section, bar, current }: { section: Section; bar: number; current: number | null }) {
  const cells = useMemo(() => {
    const symbols = new Map<string, string>();
    for (const note of section.notes) {
      symbols.set(`${rowOf(note)} ${note.step - bar * STEPS_PER_BAR}`, symbolOf(note));
    }
    return symbols;
  }, [section, bar]);
  return (
    <table className="audio-demo-bar">
      <tbody>
        {ROWS.filter((row) => STEPS.some((step) => cells.has(`${row} ${step}`))).map((row) => (
          <tr key={row}>
            <th scope="row">{row}</th>
            {STEPS.map((step) => {
              const symbol = cells.get(`${row} ${step}`);
              return (
                <td key={step} data-symbol={symbol} data-current={step === current || undefined}>
                  {symbol}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Draws the frequencies from 30 Hz to 16 kHz, and returns the loudest sample. */
function drawSpectrum(canvas: HTMLCanvasElement, analyser: AnalyserNode): number {
  const context = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const bins = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(bins);
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#ff3d9a";
  const hzPerBin = analyser.context.sampleRate / analyser.fftSize;
  for (let x = 0; x < width; x += 4) {
    const frequency = 30 * (16000 / 30) ** (x / width);
    const level = bins[Math.round(frequency / hzPerBin)]! / 255;
    context.fillRect(x, height * (1 - level), 3, height * level);
  }
  const samples = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(samples);
  return samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
}

/** The first click only allows the sound: effects are heard from the next one. */
function playEffect(cue: Cue): void {
  engine.unlock();
  engine.playCue(cue);
}

function describe({ tempo, root, scale, progression, drumBreak }: Song): string {
  const chords = progression.length > 1 ? `${progression.length} chords` : "1 chord";
  return `Jungle, ${tempo} BPM, ${noteName(root)} ${scale}, ${chords}, ${drumBreak.name} break`;
}

/** The riff of a chase depends on how far the yeti is: 0% when it appears, 100% on the skier. */
function directDemo(name: SituationName, closeness: number) {
  const situation: Situation = SITUATIONS[name];
  const y = -config.yeti.spawnDistance * (1 - closeness / 100);
  return direct({ ...situation, yeti: { ...situation.yeti, y } });
}

const stopped = { section: 0, step: -1, voices: 0, stalls: 0, peak: 0 };

export function Demo() {
  const [seed, setSeed] = useState(() => initialSeed(window.location.search));
  const [draft, setDraft] = useState(seed);
  const [history, setHistory] = useState<readonly string[]>([seed]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState<readonly Layer[]>([]);
  const [situation, setSituation] = useState<SituationName>("run");
  const [closeness, setCloseness] = useState(0);
  const [status, setStatus] = useState(stopped);
  const canvas = useRef<HTMLCanvasElement>(null);

  const song = useMemo(() => createSong(seed), [seed]);
  const { arrangement } = directDemo(situation, closeness);
  const section = useMemo(
    () => song.section(status.section, arrangement),
    [song, status.section, arrangement],
  );
  useEffect(() => engine.setMix(directDemo(situation, closeness)), [situation, closeness]);

  useEffect(() => {
    if (!isPlaying) return;
    let frame = requestAnimationFrame(function update() {
      const { analyser, position, voiceCount, stalls } = engine;
      if (analyser && position && canvas.current) {
        const peak = drawSpectrum(canvas.current, analyser);
        setStatus((previous) => ({
          ...position,
          voices: voiceCount,
          stalls,
          peak: Math.max(peak, previous.peak),
        }));
      }
      frame = requestAnimationFrame(update);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  const play = (newSeed: string, firstSection = 0) => {
    setSeed(newSeed);
    setDraft(newSeed);
    setHistory((seeds) =>
      seeds.includes(newSeed) ? seeds : [newSeed, ...seeds].slice(0, MAX_HISTORY),
    );
    // Reloading the page, or sharing its address, keeps the song.
    window.history.replaceState(null, "", `?${new URLSearchParams({ seed: newSeed })}`);
    setStatus({ ...stopped, section: firstSection });
    engine.unlock();
    engine.play(createSong(newSeed), firstSection);
    setIsPlaying(true);
  };

  const stop = () => {
    engine.stop();
    setIsPlaying(false);
  };

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    play(normalizeSeed(draft) ?? randomSeed());
  };

  const toggleLayer = (layer: Layer) => {
    if (!engine.mutedLayers.delete(layer)) engine.mutedLayers.add(layer);
    setMuted([...engine.mutedLayers]);
  };

  return (
    <main className="audio-demo">
      <h1>Music of a mountain</h1>
      <form className="audio-demo-row audio-demo-seed" onSubmit={onSubmit}>
        <TextField
          label="Mountain seed"
          value={draft}
          maxLength={32}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" color="pink">
          Play
        </Button>
        <Button color="turquoise" onClick={() => play(randomSeed())}>
          Random
        </Button>
        <Button onClick={stop} disabled={!isPlaying}>
          Stop
        </Button>
      </form>
      <div className="audio-demo-row" role="group" aria-label="Last seeds">
        <span>Last seeds</span>
        {history.map((oldSeed) => (
          <Button
            key={oldSeed}
            size="small"
            color={oldSeed === seed ? "yellow" : "paper"}
            aria-pressed={oldSeed === seed}
            onClick={() => play(oldSeed)}
          >
            {oldSeed}
          </Button>
        ))}
      </div>

      <h2>{describe(song)}</h2>
      <div className="audio-demo-row" role="group" aria-label="Sections">
        <span>Jump to</span>
        {FORM.map((kind, i) => (
          <Button
            key={i}
            size="small"
            color={isPlaying && i === status.section ? "yellow" : "paper"}
            onClick={() => play(seed, i)}
          >
            {kind}
          </Button>
        ))}
      </div>
      <div className="audio-demo-row" role="group" aria-label="Situation">
        <span>Situation</span>
        {SITUATION_NAMES.map((name) => (
          <Button
            key={name}
            size="small"
            color={name === situation ? "yellow" : "paper"}
            aria-pressed={name === situation}
            onClick={() => setSituation(name)}
          >
            {name}
          </Button>
        ))}
        <Button size="small" color="turquoise" onClick={() => engine.tapeStop()}>
          eaten
        </Button>
      </div>
      {situation === "chase" && (
        <Slider label="How close the yeti is" value={closeness} onChange={setCloseness} />
      )}
      <div className="audio-demo-row" role="group" aria-label="Effects">
        <span>Effects</span>
        {Object.entries(CUES).map(([name, cue]) => (
          <Button key={name} size="small" onClick={() => playEffect(cue)}>
            {name}
          </Button>
        ))}
        {[1, 2, 3, 4, 5].map((multiplier) => (
          <Button
            key={multiplier}
            size="small"
            color="turquoise"
            onClick={() => {
              const notes = [scoreNote(song.root, song.scale, multiplier)];
              playEffect({ type: "score", notes, pan: 0 });
            }}
          >
            ×{multiplier}
          </Button>
        ))}
        {Object.entries(SKIS).map(([name, skis]) => (
          <Button
            key={name}
            size="small"
            color="yellow"
            onClick={() => {
              engine.unlock();
              engine.setSkiing(skis);
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="audio-demo-row" role="group" aria-label="Layers">
        <span>Layers</span>
        {LAYERS.map((layer) => (
          <Button
            key={layer}
            size="small"
            color={muted.includes(layer) ? "paper" : "yellow"}
            aria-pressed={!muted.includes(layer)}
            onClick={() => toggleLayer(layer)}
          >
            {layer}
          </Button>
        ))}
      </div>

      <canvas ref={canvas} className="audio-demo-spectrum" width={900} height={128} />
      <p>
        Section {status.section + 1} ({sectionKind(status.section)}). Voices: {status.voices}.
        Loudest peak: {Math.round(status.peak * 100)}%. Stumbles: {status.stalls}.
      </p>
      <div className="audio-demo-bars">
        {Array.from({ length: section.steps / STEPS_PER_BAR }, (_, bar) => {
          const step = status.step - bar * STEPS_PER_BAR;
          const isCurrent = isPlaying && step >= 0 && step < STEPS_PER_BAR;
          return <Bar key={bar} section={section} bar={bar} current={isCurrent ? step : null} />;
        })}
      </div>
    </main>
  );
}
