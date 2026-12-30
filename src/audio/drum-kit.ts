import { createNoise, saturationCurve } from "./noise";
import { type Drum, DRUMS } from "./track";

const SAMPLE_RATE = 48000;

/** Fades `param` from a value to almost nothing. */
function decay(param: AudioParam, from: number, seconds: number): void {
  param.setValueAtTime(from, 0);
  param.exponentialRampToValueAtTime(from / 1000, seconds);
}

function tone(ctx: OfflineAudioContext, out: AudioNode, level: number, seconds: number) {
  const oscillator = new OscillatorNode(ctx);
  const gain = new GainNode(ctx);
  decay(gain.gain, level, seconds);
  oscillator.connect(gain).connect(out);
  oscillator.start();
  return oscillator;
}

function noise(
  ctx: OfflineAudioContext,
  out: AudioNode,
  filter: BiquadFilterOptions,
  level: number,
  seconds: number,
): void {
  const buffer = new AudioBuffer({ length: ctx.length, sampleRate: ctx.sampleRate });
  buffer.copyToChannel(createNoise(filter.type ?? "", ctx.length), 0);
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const gain = new GainNode(ctx);
  decay(gain.gain, level, seconds);
  source.connect(new BiquadFilterNode(ctx, filter)).connect(gain).connect(out);
  source.start();
}

/** Six clashing square waves, the usual way to synthesise a cymbal. */
function metal(ctx: OfflineAudioContext, out: AudioNode, level: number, seconds: number): void {
  const filter = new BiquadFilterNode(ctx, { type: "highpass", frequency: 6500 });
  const gain = new GainNode(ctx);
  decay(gain.gain, level, seconds);
  filter.connect(gain).connect(out);
  for (const frequency of [205, 304, 369, 522, 540, 800]) {
    const oscillator = new OscillatorNode(ctx, { type: "square", frequency: frequency * 1.6 });
    oscillator.connect(filter);
    oscillator.start();
  }
}

interface Recipe {
  seconds: number;
  /** Saturation of the whole sound: gives the grain of an old sampler. */
  drive: number;
  build(ctx: OfflineAudioContext, out: AudioNode): void;
}

const RECIPES: Record<Drum, Recipe> = {
  kick: {
    seconds: 0.32,
    drive: 2.5,
    build(ctx, out) {
      const body = tone(ctx, out, 0.9, 0.3);
      body.frequency.setValueAtTime(190, 0);
      body.frequency.exponentialRampToValueAtTime(58, 0.07);
      noise(ctx, out, { type: "bandpass", frequency: 2800, Q: 0.6 }, 0.35, 0.025);
      // The room around the drum.
      noise(ctx, out, { type: "lowpass", frequency: 500 }, 0.18, 0.22);
    },
  },
  snare: {
    seconds: 0.34,
    drive: 2.2,
    build(ctx, out) {
      const body = tone(ctx, out, 0.55, 0.14);
      body.frequency.setValueAtTime(290, 0);
      body.frequency.exponentialRampToValueAtTime(195, 0.03);
      const ring = tone(ctx, out, 0.2, 0.1);
      ring.frequency.value = 410;
      noise(ctx, out, { type: "highpass", frequency: 1700 }, 0.6, 0.2);
      noise(ctx, out, { type: "bandpass", frequency: 950, Q: 0.7 }, 0.3, 0.33);
    },
  },
  hat: {
    seconds: 0.09,
    drive: 1.5,
    build(ctx, out) {
      metal(ctx, out, 0.25, 0.06);
      noise(ctx, out, { type: "highpass", frequency: 7500 }, 0.5, 0.08);
    },
  },
  ride: {
    seconds: 0.6,
    drive: 1.2,
    build(ctx, out) {
      metal(ctx, out, 0.4, 0.6);
      noise(ctx, out, { type: "highpass", frequency: 8500 }, 0.25, 0.2);
    },
  },
  crash: {
    seconds: 1.8,
    drive: 1.5,
    build(ctx, out) {
      metal(ctx, out, 0.25, 1.4);
      noise(ctx, out, { type: "highpass", frequency: 4500 }, 0.6, 1.8);
    },
  },
};

export interface DrumSound {
  forward: AudioBuffer;
  reversed: AudioBuffer;
}
export type DrumKit = Record<Drum, DrumSound>;

function copy(source: Float32Array<ArrayBuffer>): AudioBuffer {
  const buffer = new AudioBuffer({ length: source.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(source, 0);
  return buffer;
}

async function renderDrum({ seconds, drive, build }: Recipe): Promise<DrumSound> {
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * SAMPLE_RATE), SAMPLE_RATE);
  const saturation = new WaveShaperNode(ctx, { curve: saturationCurve(drive) });
  saturation.connect(ctx.destination);
  build(ctx, saturation);

  const samples = (await ctx.startRendering()).getChannelData(0);
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0.001);
  const normalized = samples.map((value) => value / peak);
  return { forward: copy(normalized), reversed: copy(normalized.slice().reverse()) };
}

/** Synthesises every drum into memory. Possible at any time, even before sound is allowed. */
export async function renderDrumKit(): Promise<DrumKit> {
  const sounds = await Promise.all(
    DRUMS.map(async (drum) => [drum, await renderDrum(RECIPES[drum])] as const),
  );
  return Object.fromEntries(sounds) as DrumKit;
}
