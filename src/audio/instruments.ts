import { config } from "../game/config";
import type { DrumKit } from "./drum-kit";
import type { Mixer } from "./mixer";
import { saturationCurve } from "./noise";
import { midiToHz, semitonesToRate } from "./theory";
import type { Drum, DrumNote, Note, PitchedNote, SoundColor } from "./track";

const DRUM_LEVELS: Record<Drum, number> = {
  kick: 0.95,
  snare: 0.75,
  hat: 0.34,
  ride: 0.2,
  crash: 0.3,
};
const DRUM_PANS: Record<Drum, number> = { kick: 0, snare: 0, hat: 0.2, ride: -0.3, crash: -0.15 };
const BASS_CURVE = saturationCurve(2.5);

/** Plays notes at exact times. */
export function createInstruments(ctx: BaseAudioContext, mixer: Mixer, kit: DrumKit) {
  /** Notes being played or scheduled. */
  const voices = new Set<AudioScheduledSourceNode[]>();
  let color: SoundColor = { breakPitch: 2, padCutoff: 1700, stabCutoff: 2400 };

  /** Disconnects the nodes of a note once all its sources have ended. */
  function track(sources: AudioScheduledSourceNode[], last: AudioNode): void {
    voices.add(sources);
    let remaining = sources.length;
    for (const source of sources) {
      source.addEventListener("ended", () => {
        if (--remaining > 0) return;
        last.disconnect();
        voices.delete(sources);
      });
    }
  }

  function playDrum(note: DrumNote, time: number, stepSeconds: number): void {
    const { drum, velocity, pitch, isReversed, hasEcho } = note;
    const buffer = kit[drum][isReversed ? "reversed" : "forward"];
    const playbackRate = semitonesToRate(color.breakPitch + pitch);
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate });
    const gain = new GainNode(ctx, { gain: DRUM_LEVELS[drum] * velocity });
    const pan = new StereoPannerNode(ctx, { pan: DRUM_PANS[drum] });
    source.connect(gain).connect(pan).connect(mixer.drums);
    if (hasEcho) pan.connect(mixer.echo);
    // A reversed hit swells for two steps, and stops dead.
    const skipped = isReversed ? buffer.duration - 2 * stepSeconds * playbackRate : 0;
    source.start(time, Math.max(0, skipped));
    track([source], pan);
    if (drum === "kick" && !isReversed) mixer.pumpAt(time);
  }

  /** Deep sine, with enough harmonics to be heard on small speakers. */
  function playSub({ midi, slideFrom, steps }: PitchedNote, time: number, stepSeconds: number) {
    const end = time + steps * stepSeconds;
    const oscillator = new OscillatorNode(ctx);
    oscillator.frequency.setValueAtTime(midiToHz(slideFrom ?? midi), time);
    oscillator.frequency.exponentialRampToValueAtTime(midiToHz(midi), time + 0.09);
    const saturation = new WaveShaperNode(ctx, { curve: BASS_CURVE });
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(1, time + 0.008);
    gain.gain.setValueAtTime(1, end - 0.03);
    gain.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(saturation).connect(gain).connect(mixer.bass);
    oscillator.start(time);
    oscillator.stop(end);
    track([oscillator], gain);
  }

  /** Two detuned saws, one on each side, behind a filter that opens slowly. */
  function playPad({ midi, steps }: PitchedNote, time: number, stepSeconds: number): void {
    const end = time + steps * stepSeconds;
    const release = 0.8;
    const filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 500, Q: 0.8 });
    filter.frequency.setValueAtTime(500, time);
    filter.frequency.linearRampToValueAtTime(color.padCutoff, (time + end) / 2);
    filter.frequency.linearRampToValueAtTime(700, end);
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(1, time + 0.5);
    gain.gain.setValueAtTime(1, end - 0.05);
    gain.gain.linearRampToValueAtTime(0, end + release);
    filter.connect(gain).connect(mixer.pad);
    const oscillators = [-1, 1].map((side) => {
      const oscillator = new OscillatorNode(ctx, {
        type: "sawtooth",
        frequency: midiToHz(midi),
        detune: side * 9,
      });
      oscillator.connect(new StereoPannerNode(ctx, { pan: side * 0.7 })).connect(filter);
      oscillator.start(time);
      oscillator.stop(end + release);
      return oscillator;
    });
    track(oscillators, gain);
  }

  /** Short, bright and wide: five detuned saws whose filter closes at once. */
  function playStab({ midi, steps }: PitchedNote, time: number, stepSeconds: number): void {
    const end = time + steps * stepSeconds + 0.12;
    const filter = new BiquadFilterNode(ctx, { type: "lowpass", Q: 2 });
    filter.frequency.setValueAtTime(color.stabCutoff * 2, time);
    filter.frequency.exponentialRampToValueAtTime(color.stabCutoff / 4, end);
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(1, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    filter.connect(gain).connect(mixer.stab);
    const sides = [-0.6, 0.6].map((pan) => {
      const panner = new StereoPannerNode(ctx, { pan });
      panner.connect(filter);
      return panner;
    });
    const oscillators = [-16, -7, 0, 7, 16].map((detune, i) => {
      const oscillator = new OscillatorNode(ctx, {
        type: "sawtooth",
        frequency: midiToHz(midi),
        detune,
      });
      oscillator.connect(sides[i % 2]!);
      oscillator.start(time);
      oscillator.stop(end);
      return oscillator;
    });
    track(oscillators, gain);
  }

  /** The scream of the raves: a thick chord of saws that slides up to its note. */
  function playHoover({ midi, steps }: PitchedNote, time: number, stepSeconds: number): void {
    const end = time + steps * stepSeconds;
    const filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 3200, Q: 1.5 });
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(1, time + 0.02);
    gain.gain.setValueAtTime(1, end - 0.04);
    gain.gain.linearRampToValueAtTime(0, end);
    filter.connect(gain).connect(mixer.hoover);
    const oscillators = [-1224, -1176, -22, 0, 22].map((detune) => {
      const oscillator = new OscillatorNode(ctx, { type: "sawtooth", detune });
      const frequency = midiToHz(midi);
      oscillator.frequency.setValueAtTime(frequency * semitonesToRate(-7), time);
      oscillator.frequency.exponentialRampToValueAtTime(frequency, time + 0.09);
      // Falls at the end, like a sigh.
      oscillator.frequency.setValueAtTime(frequency, end - 0.06);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * semitonesToRate(-3), end);
      oscillator.connect(filter);
      oscillator.start(time);
      oscillator.stop(end);
      return oscillator;
    });
    track(oscillators, gain);
  }

  return {
    setColor(newColor: SoundColor): void {
      color = newColor;
    },
    get voiceCount() {
      return voices.size;
    },
    play(note: Note, time: number, stepSeconds: number): void {
      if (voices.size >= config.audio.maxVoices) return;
      if (note.layer === "drums") playDrum(note, time, stepSeconds);
      else if (note.layer === "bass") playSub(note, time, stepSeconds);
      else if (note.layer === "stab") playStab(note, time, stepSeconds);
      else if (note.layer === "hoover") playHoover(note, time, stepSeconds);
      else playPad(note, time, stepSeconds);
    },
    /** Silences everything, including the notes already scheduled. */
    stopAll(time = 0): void {
      for (const sources of voices) for (const source of sources) source.stop(time);
    },
  };
}
