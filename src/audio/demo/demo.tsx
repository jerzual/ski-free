import { useEffect, useRef, useState } from "react";
import { Button } from "../../ui";
import { createAudioEngine, preloadAudio } from "../engine";
import { jungleLoop } from "../jungle-loop";
import { type DrumBar, JUNGLE_BREAK } from "../patterns";
import { DRUMS, type Layer, LAYERS, STEPS_PER_BAR } from "../track";
import "./demo.css";

const engine = createAudioEngine();
preloadAudio();

const STEPS = Array.from({ length: STEPS_PER_BAR }, (_, step) => step);

function Bar({ bar, current }: { bar: DrumBar; current: number | null }) {
  return (
    <table className="audio-demo-bar">
      <tbody>
        {([...DRUMS, "pitch"] as const)
          .filter((row) => bar[row])
          .map((row) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {STEPS.map((step) => {
                const symbol = bar[row]![step]!;
                return (
                  <td key={step} data-symbol={symbol} data-current={step === current || undefined}>
                    {/[.0]/.test(symbol) ? "" : symbol}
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

export function Demo() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState<readonly Layer[]>([]);
  const [status, setStatus] = useState({ step: 0, voices: 0, stalls: 0, peak: 0 });
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isPlaying) return;
    let frame = requestAnimationFrame(function update() {
      const { analyser, position, voiceCount, stalls } = engine;
      if (analyser && canvas.current) {
        const peak = drawSpectrum(canvas.current, analyser);
        setStatus((previous) => ({
          step: position?.step ?? 0,
          voices: voiceCount,
          stalls,
          peak: Math.max(peak, previous.peak),
        }));
      }
      frame = requestAnimationFrame(update);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  const toggle = () => {
    if (isPlaying) engine.stop();
    else {
      setStatus({ step: 0, voices: 0, stalls: 0, peak: 0 });
      engine.play(jungleLoop);
    }
    setIsPlaying(!isPlaying);
  };

  const toggleLayer = (layer: Layer) => {
    if (!engine.mutedLayers.delete(layer)) engine.mutedLayers.add(layer);
    setMuted([...engine.mutedLayers]);
  };

  return (
    <main className="audio-demo">
      <h1>Jungle loop, {jungleLoop.tempo} BPM</h1>
      <div className="audio-demo-row">
        <Button color="pink" onClick={toggle}>
          {isPlaying ? "Stop" : "Play"}
        </Button>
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
        Voices: {status.voices}. Loudest peak: {Math.round(status.peak * 100)}%. Stumbles:{" "}
        {status.stalls}.
      </p>
      <div className="audio-demo-bars">
        {JUNGLE_BREAK.map((bar, i) => {
          const step = status.step - i * STEPS_PER_BAR;
          const isCurrent = isPlaying && step >= 0 && step < STEPS_PER_BAR;
          return <Bar key={i} bar={bar} current={isCurrent ? step : null} />;
        })}
      </div>
    </main>
  );
}
