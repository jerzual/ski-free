import type { Cue, SkiingSound } from "./cues";
import type { Mixer } from "./mixer";
import { createNoise, saturationCurve } from "./noise";
import { midiToHz } from "./theory";

const NOISE_SECONDS = 2;
const GROWL_CURVE = saturationCurve(4);

/** A value that moves from one to another during a sound. */
type Slide = readonly [from: number, to: number];

interface Shape {
  /** Seconds after now. */
  delay?: number;
  seconds: number;
  attack?: number;
  level: number;
}

interface Voice extends Shape {
  /** Pitch, in Hz: up or down to the middle, then to the end. */
  pitch: readonly [number, number, number];
  /** The two resonances that make a vowel, in Hz. */
  vowel: readonly [Slide, Slide];
  /** Speed and depth of the tremor of the throat. */
  growl?: Slide;
  /** Share of breath in the voice. */
  breath?: number;
}

/** Every sound effect, synthesised on the spot. */
export function createSfx(ctx: BaseAudioContext, { effects, effectsReverb }: Mixer) {
  const noise = new AudioBuffer({
    length: NOISE_SECONDS * ctx.sampleRate,
    sampleRate: ctx.sampleRate,
  });
  noise.copyToChannel(createNoise("effects", noise.length), 0);

  /** Volume of a sound over time. It's disconnected when `source`, its last one, ends. */
  function envelope({ delay = 0, seconds, attack = 0.004, level }: Shape, out: AudioNode) {
    const start = ctx.currentTime + delay;
    const end = start + seconds;
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(level / 1000, end);
    gain.connect(out);
    const run = (source: AudioScheduledSourceNode) => {
      source.addEventListener("ended", () => gain.disconnect());
      source.start(start);
      source.stop(end);
    };
    return { gain, start, end, run };
  }

  function slide(param: AudioParam, [from, to]: Slide, start: number, end: number): void {
    param.setValueAtTime(from, start);
    param.exponentialRampToValueAtTime(to, end);
  }

  function tone(shape: Shape, pitch: Slide, out: AudioNode, type: OscillatorType = "sine"): void {
    const { gain, start, end, run } = envelope(shape, out);
    const oscillator = new OscillatorNode(ctx, { type });
    slide(oscillator.frequency, pitch, start, end);
    oscillator.connect(gain);
    run(oscillator);
  }

  function hiss(
    shape: Shape,
    frequency: Slide,
    out: AudioNode,
    options: BiquadFilterOptions = {},
  ): void {
    const { gain, start, end, run } = envelope(shape, out);
    const filter = new BiquadFilterNode(ctx, { type: "bandpass", Q: 0.8, ...options });
    slide(filter.frequency, frequency, start, end);
    const source = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    source.connect(filter).connect(gain);
    run(source);
  }

  /** Something between a mouth and a synthesiser. */
  function voice({ pitch, vowel, growl, breath = 0, ...shape }: Voice, out: AudioNode): void {
    const { gain, start, end, run } = envelope(shape, out);
    const throat = new WaveShaperNode(ctx, { curve: GROWL_CURVE });
    const tremor = new GainNode(ctx, { gain: 1 });
    tremor.connect(throat);
    vowel.forEach((resonance, i) => {
      const filter = new BiquadFilterNode(ctx, { type: "bandpass", Q: 4 + i * 2 });
      slide(filter.frequency, resonance, start, end);
      throat.connect(filter).connect(gain);
    });

    const cords = new OscillatorNode(ctx, { type: "sawtooth" });
    const middle = (start + end) / 2;
    slide(cords.frequency, [pitch[0], pitch[1]], start, middle);
    cords.frequency.exponentialRampToValueAtTime(pitch[2], end);
    cords.connect(tremor);
    if (growl) {
      const [speed, depth] = growl;
      const shaker = new OscillatorNode(ctx, { type: "triangle", frequency: speed });
      shaker.connect(new GainNode(ctx, { gain: depth })).connect(tremor.gain);
      shaker.start(start);
      shaker.stop(end);
    }
    if (breath > 0) {
      const air = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
      air.connect(new GainNode(ctx, { gain: breath })).connect(tremor);
      air.start(start);
      air.stop(end);
    }
    run(cords);
  }

  /** Two sine waves, one shaking the other: the sound of the electric pianos of the time. */
  function bell(shape: Shape, midi: number, out: AudioNode): void {
    const { gain, start, end, run } = envelope(shape, out);
    const frequency = midiToHz(midi);
    const carrier = new OscillatorNode(ctx, { frequency });
    const modulator = new OscillatorNode(ctx, { frequency: frequency * 3 });
    const depth = new GainNode(ctx);
    slide(depth.gain, [frequency * 2, frequency * 0.02], start, start + shape.seconds * 0.6);
    modulator.connect(depth).connect(carrier.frequency);
    modulator.start(start);
    modulator.stop(end);
    carrier.connect(gain);
    run(carrier);
  }

  /** Place in the stereo image, removed after the longest sound. */
  function placed(pan: number, seconds: number, hasReverb = false): AudioNode {
    const panner = new StereoPannerNode(ctx, { pan });
    panner.connect(effects);
    if (hasReverb) panner.connect(effectsReverb);
    const clock = new ConstantSourceNode(ctx, { offset: 0 });
    clock.addEventListener("ended", () => panner.disconnect());
    clock.start();
    clock.stop(ctx.currentTime + seconds);
    return panner;
  }

  function play(cue: Cue): void {
    switch (cue.type) {
      case "launch":
        if (cue.cause === "bump") {
          tone({ seconds: 0.1, level: 0.3 }, [150, 90], effects);
        } else if (cue.cause === "jump") {
          hiss({ seconds: 0.22, attack: 0.05, level: 0.5 }, [500, 1600], effects);
          tone({ seconds: 0.16, level: 0.22 }, [180, 420], effects, "triangle");
        } else {
          hiss({ seconds: 0.7, attack: 0.12, level: 0.7 }, [350, 2600], effects);
          tone({ seconds: 0.4, level: 0.25 }, [160, 640], effects, "triangle");
        }
        break;
      case "land": {
        const weight = { bump: 0.35, jump: 0.6, ramp: 1 }[cue.cause];
        tone({ seconds: 0.18, level: 0.8 * weight }, [130, 48], effects);
        hiss({ seconds: 0.28, level: 0.6 * weight }, [1500, 500], effects);
        break;
      }
      case "trick":
        hiss({ seconds: 0.5, attack: 0.2, level: 0.45 }, [800, 5000], effects, { Q: 3 });
        tone({ seconds: 0.5, attack: 0.05, level: 0.14 }, [330, 1320], effects, "sawtooth");
        break;
      case "score": {
        const out = placed(cue.pan, 1.5, true);
        cue.notes.forEach((midi, i) => {
          bell({ delay: i * 0.075, seconds: 0.55, level: 0.3 }, midi, out);
        });
        break;
      }
      case "crash":
        tone({ seconds: 0.25, level: 0.55 }, [170, 42], effects);
        hiss({ seconds: 0.7, level: 0.5 }, [3200, 600], effects, { Q: 0.4 });
        voice(
          {
            delay: 0.09,
            seconds: 0.42,
            attack: 0.02,
            level: 0.7,
            pitch: [260, 340, 170],
            vowel: [
              [850, 380],
              [1300, 800],
            ],
          },
          effects,
        );
        break;
      case "roar": {
        const seconds = cue.isFar ? 1.7 : 1.25;
        voice(
          {
            seconds,
            attack: 0.12,
            level: cue.isFar ? 0.45 : 1.1,
            pitch: [75, 125, 55],
            vowel: [
              [420, 620],
              [950, 1300],
            ],
            growl: [27, 0.7],
            breath: 0.5,
          },
          placed(cue.pan, seconds, true),
        );
        break;
      }
      case "groan":
        voice(
          {
            seconds: 1.1,
            attack: 0.08,
            level: 0.5,
            pitch: [150, 120, 62],
            vowel: [
              [600, 300],
              [1000, 650],
            ],
            growl: [18, 0.3],
            breath: 0.15,
          },
          placed(0, 1.1, true),
        );
        break;
      case "bite": {
        // The skis are the crunchiest.
        const bright = 1 + cue.index * 0.25;
        for (const delay of [0, 0.05, 0.085]) {
          hiss({ delay, seconds: 0.07, level: 0.7 }, [2600 * bright, 900], effects, { Q: 1.5 });
        }
        tone({ seconds: 0.09, level: 0.5 }, [240, 90], effects, "triangle");
        break;
      }
      case "burp":
        voice(
          {
            seconds: 0.75,
            attack: 0.03,
            level: 1.6,
            pitch: [70, 105, 62],
            vowel: [
              [380, 560],
              [800, 1050],
            ],
            growl: [38, 0.9],
            breath: 0.2,
          },
          placed(0, 0.75, true),
        );
        break;
      case "bark": {
        const out = placed(cue.pan, 0.6);
        for (const delay of [0, 0.24]) {
          voice(
            {
              delay,
              seconds: 0.15,
              attack: 0.012,
              level: 0.75,
              pitch: [300, 520, 210],
              vowel: [
                [600, 900],
                [1500, 1100],
              ],
              breath: 0.35,
            },
            out,
          );
        }
        break;
      }
      case "focus":
        tone({ seconds: 0.07, level: 0.3 }, [1320, 880], effects, "triangle");
        break;
      case "press":
        tone({ seconds: 0.11, level: 0.32 }, [330, 990], effects, "triangle");
        break;
    }
  }

  // The skis never stop: only their level changes.
  const skis = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
  const band = (options: BiquadFilterOptions) => {
    const level = new GainNode(ctx, { gain: 0 });
    skis.connect(new BiquadFilterNode(ctx, options)).connect(level).connect(effects);
    return level.gain;
  };
  const glide = band({ type: "bandpass", frequency: 420, Q: 0.6 });
  const edge = band({ type: "bandpass", frequency: 3400, Q: 0.7 });
  skis.start();
  let previous: SkiingSound = { glide: 0, edge: 0 };

  return {
    play,
    /** Can be called every frame. */
    setSkiing(sound: SkiingSound): void {
      const change = Math.abs(sound.glide - previous.glide) + Math.abs(sound.edge - previous.edge);
      const isSilent = sound.glide + sound.edge === 0;
      if (change < 0.02 && !(isSilent && change > 0)) return;
      previous = sound;
      glide.setTargetAtTime(sound.glide * 0.1, ctx.currentTime, 0.03);
      edge.setTargetAtTime(sound.edge * 0.09, ctx.currentTime, 0.03);
    },
  };
}
