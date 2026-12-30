import { config } from "../game/config";
import { createNoise } from "./noise";

const { levels, pumping } = config.audio;

const REVERB_SECONDS = 2.2;

/** Impulse of a large dark room: noise that fades out, different on each side. */
function createImpulse(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.ceil(REVERB_SECONDS * ctx.sampleRate);
  const impulse = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: ctx.sampleRate });
  for (const channel of [0, 1]) {
    const samples = createNoise(`reverb-${channel}`, length);
    for (let i = 0; i < length; i++) samples[i]! *= (1 - i / length) ** 3;
    impulse.copyToChannel(samples, channel);
  }
  return impulse;
}

/** Where instruments plug in, and everything between them and the speakers. */
export function createMixer(ctx: BaseAudioContext, destination: AudioNode) {
  const limiter = new DynamicsCompressorNode(ctx, {
    threshold: -4,
    knee: 0,
    ratio: 20,
    attack: 0.002,
    release: 0.12,
  });
  limiter.connect(destination);
  const global = new GainNode(ctx, { gain: levels.global });
  global.connect(limiter);

  const bus = (level: number, out: AudioNode = global) => {
    const gain = new GainNode(ctx, { gain: level });
    gain.connect(out);
    return gain;
  };

  const pump = bus(1);
  const drums = bus(levels.drums);
  const bass = bus(levels.bass, pump);
  const pad = bus(levels.pad, pump);
  const stab = bus(levels.stab, pump);

  const reverb = new ConvolverNode(ctx, { buffer: createImpulse(ctx) });
  reverb.connect(bus(levels.reverb));
  pad.connect(reverb);
  stab.connect(reverb);

  const echo = new DelayNode(ctx, { maxDelayTime: 2 });
  const echoFilter = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1400, Q: 0.5 });
  const echoFeedback = new GainNode(ctx, { gain: 0.5 });
  echo.connect(echoFilter).connect(echoFeedback).connect(echo);
  echoFilter.connect(bus(levels.echo));
  stab.connect(echo);

  return {
    drums,
    bass,
    pad,
    stab,
    echo,
    setEchoSeconds(seconds: number) {
      echo.delayTime.value = seconds;
    },
    /** A kick pushes the bass and the pads down for an instant. */
    pumpAt(time: number) {
      pump.gain.setTargetAtTime(1 - pumping.depth, time, 0.004);
      pump.gain.setTargetAtTime(1, time + 0.03, pumping.recoverySeconds);
    },
  };
}

export type Mixer = ReturnType<typeof createMixer>;
