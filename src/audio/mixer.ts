import { config } from "../game/config";
import type { Mix } from "./director";
import { createNoise, saturationCurve } from "./noise";
import { midiToHz } from "./theory";

const { levels, pumping, playerLevels } = config.audio;

const REVERB_SECONDS = 2.2;
const TAPE_STOP_SECONDS = 0.9;

/** Set by the player, in percent. */
export type PlayerLevels = Record<keyof typeof playerLevels, number>;

/** Squared, so that every step sounds about as big as the others. */
const percentToGain = (percent: number) => (percent / 100) ** 2;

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

  // Only the player changes these three.
  const global = new GainNode(ctx, { gain: percentToGain(playerLevels.global) });
  const playerMusic = new GainNode(ctx, { gain: percentToGain(playerLevels.music) });
  const playerEffects = new GainNode(ctx, { gain: percentToGain(playerLevels.effects) });
  global.connect(limiter);
  playerMusic.connect(global);
  playerEffects.connect(global);

  // All the music goes through: tape, filters, level of the director, and a cut between tracks.
  const music = new GainNode(ctx, { gain: levels.music });
  const tape = new DelayNode(ctx, { maxDelayTime: 1, delayTime: 0 });
  const lowpass = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 20000 });
  const highpass = new BiquadFilterNode(ctx, { type: "highpass", frequency: 20 });
  const level = new GainNode(ctx);
  const cut = new GainNode(ctx);
  music.connect(tape).connect(lowpass).connect(highpass).connect(level).connect(cut);
  // Makes room for the loudest effects.
  const dip = new GainNode(ctx);
  cut.connect(dip).connect(playerMusic);

  const bus = (gain: number, out: AudioNode = music) => {
    const node = new GainNode(ctx, { gain });
    node.connect(out);
    return node;
  };

  const effects = bus(levels.effects, playerEffects);
  const pump = bus(1);
  const drums = bus(levels.drums);
  const bass = bus(levels.bass, pump);
  // Laptop speakers play nothing that low: they get the harmonics, and the ear guesses the note.
  const harmonics = new WaveShaperNode(ctx, { curve: saturationCurve(12), oversample: "2x" });
  const harmonicsLow = new BiquadFilterNode(ctx, { type: "highpass", frequency: 220 });
  const harmonicsHigh = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 1100 });
  bass.connect(harmonics).connect(harmonicsLow).connect(harmonicsHigh);
  harmonicsHigh.connect(bus(levels.bassHarmonics, pump));
  const pad = bus(levels.pad, pump);
  const stab = bus(levels.stab, pump);
  const hoover = bus(levels.hoover, pump);

  const impulse = createImpulse(ctx);
  const reverb = new ConvolverNode(ctx, { buffer: impulse });
  reverb.connect(bus(levels.reverb));
  for (const source of [pad, stab, hoover]) source.connect(reverb);

  const effectsReverb = new ConvolverNode(ctx, { buffer: impulse });
  effectsReverb.connect(bus(levels.effectsReverb, effects));

  const echo = new DelayNode(ctx, { maxDelayTime: 2 });
  const echoFilter = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1400, Q: 0.5 });
  const echoFeedback = new GainNode(ctx, { gain: 0.5 });
  echo.connect(echoFilter).connect(echoFeedback).connect(echo);
  echoFilter.connect(bus(levels.echo));
  stab.connect(echo);

  // Two low notes that rub against each other, always running.
  const drone = bus(0);
  const droneFilter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 260, Q: 3 });
  droneFilter.connect(drone);
  const droneNotes = [-14, 14].map((detune) => {
    const oscillator = new OscillatorNode(ctx, { type: "sawtooth", detune });
    oscillator.connect(droneFilter);
    oscillator.start();
    return oscillator;
  });

  const targets = new Map<AudioParam, number>();
  /** Moves a setting smoothly, and only when it has really changed: it's called every frame. */
  const glide = (param: AudioParam, target: number, seconds: number) => {
    const previous = targets.get(param);
    if (previous !== undefined && Math.abs(target - previous) <= Math.abs(previous) * 0.005) return;
    targets.set(param, target);
    param.setTargetAtTime(target, ctx.currentTime, seconds / 3);
  };

  return {
    drums,
    bass,
    pad,
    stab,
    hoover,
    echo,
    effects,
    effectsReverb,
    /** Tunes what depends on the track. */
    setTrack(tempo: number, root: number) {
      // Three quarters of a beat.
      echo.delayTime.value = (60 / tempo) * 0.75;
      for (const note of droneNotes) note.frequency.value = midiToHz(root + 12);
    },
    /** A kick pushes the bass and the pads down for an instant. */
    pumpAt(time: number) {
      pump.gain.setTargetAtTime(1 - pumping.depth, time, 0.004);
      pump.gain.setTargetAtTime(1, time + 0.03, pumping.recoverySeconds);
    },
    /** Lowers the music for a moment. */
    dipMusic(seconds: number) {
      const now = ctx.currentTime;
      dip.gain.cancelScheduledValues(now);
      dip.gain.setTargetAtTime(0.4, now, 0.02);
      dip.gain.setTargetAtTime(1, now + seconds, 0.15);
    },
    setMix(mix: Mix) {
      glide(lowpass.frequency, mix.lowpass, 0.08);
      glide(highpass.frequency, mix.highpass, 0.12);
      glide(level.gain, mix.level, 0.2);
      // Released slowly: the riff goes on until the end of the bar, and must not end in a blast.
      glide(hoover.gain, mix.chaseLevel * levels.hoover, mix.arrangement === "chase" ? 0.4 : 3);
      glide(drone.gain, mix.drone * levels.drone, 1);
    },
    setPlayerLevels(player: PlayerLevels) {
      glide(global.gain, percentToGain(player.global), 0.05);
      glide(playerMusic.gain, percentToGain(player.music), 0.05);
      glide(playerEffects.gain, percentToGain(player.effects), 0.05);
    },
    /** Slows the music down to a halt, like a tape without its motor. Gives the time of silence. */
    tapeStop(): number {
      // A delay that grows by one second per second plays the same instant over and over.
      const now = ctx.currentTime;
      const segments = 16;
      tape.delayTime.setValueAtTime(0, now);
      for (let i = 1; i <= segments; i++) {
        const elapsed = (i / segments) * TAPE_STOP_SECONDS;
        tape.delayTime.linearRampToValueAtTime(
          elapsed ** 2 / (2 * TAPE_STOP_SECONDS),
          now + elapsed,
        );
      }
      const end = now + TAPE_STOP_SECONDS;
      cut.gain.setValueAtTime(1, now + TAPE_STOP_SECONDS * 0.6);
      cut.gain.linearRampToValueAtTime(0, end);
      return end;
    },
    /** Fades out what was playing, and is ready for another track at the given time. */
    cutUntil(time: number) {
      const now = ctx.currentTime;
      cut.gain.cancelScheduledValues(now);
      cut.gain.setTargetAtTime(0, now, 0.01);
      cut.gain.setValueAtTime(1, time);
      tape.delayTime.cancelScheduledValues(now);
      tape.delayTime.setValueAtTime(0, time);
    },
  };
}

export type Mixer = ReturnType<typeof createMixer>;
