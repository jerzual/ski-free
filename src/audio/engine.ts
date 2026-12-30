import { config } from "../game/config";
import { renderDrumKit } from "./drum-kit";
import { createInstruments } from "./instruments";
import { createMixer } from "./mixer";
import { createSequencer, type Sequencer } from "./sequencer";
import { useAudioStore } from "./store";
import type { Layer, Track } from "./track";

const { lookaheadSeconds, timerSeconds } = config.audio;

/** Leaves time to prepare the first notes. */
const START_DELAY_SECONDS = 0.1;

async function createSound() {
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const updateStore = () => {
    if (ctx.state === "running") useAudioStore.setState({ isUnlocked: true });
  };
  ctx.addEventListener("statechange", updateStore);
  updateStore();
  const analyser = new AnalyserNode(ctx, { fftSize: 2048 });
  analyser.connect(ctx.destination);
  const mixer = createMixer(ctx, analyser);
  return { ctx, analyser, mixer, instruments: createInstruments(ctx, mixer, await drumKit()) };
}

let kit: ReturnType<typeof renderDrumKit> | undefined;
const drumKit = () => (kit ??= renderDrumKit());

/** Plays tracks. The sound itself is only created when first needed. */
export function createAudioEngine() {
  let sound: Awaited<ReturnType<typeof createSound>> | undefined;
  let creation: Promise<void> | undefined;
  let track: Track | null = null;
  let firstSection = 0;
  let sequencer: Sequencer | null = null;
  let isPaused = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  const mutedLayers = new Set<Layer>();

  const tick = () => {
    if (sound && !isPaused) sequencer?.tick(sound.ctx.currentTime);
  };

  function startSequencer(): void {
    if (!sound || !track) return;
    const { ctx, mixer, instruments } = sound;
    // Three quarters of a beat.
    mixer.setEchoSeconds((60 / track.tempo) * 0.75);
    instruments.setColor(track.color);
    sequencer = createSequencer(track, ctx.currentTime + START_DELAY_SECONDS, {
      lookaheadSeconds,
      firstSection,
      play: (note, time, stepSeconds) => {
        if (!mutedLayers.has(note.layer)) instruments.play(note, time, stepSeconds);
      },
    });
    tick();
  }

  /** Until the first click or key press, browsers ignore this. */
  function applyPause(): void {
    if (!sound) return;
    const change = isPaused || !track ? sound.ctx.suspend() : sound.ctx.resume();
    change.catch(() => {});
  }

  return {
    mutedLayers,
    get stalls() {
      return sequencer?.stalls ?? 0;
    },
    get voiceCount() {
      return sound?.instruments.voiceCount ?? 0;
    },
    get analyser() {
      return sound?.analyser ?? null;
    },
    /** Section and step being heard. */
    get position() {
      return sound && sequencer ? sequencer.positionAt(sound.ctx.currentTime) : null;
    },
    /** Call it on the first click or key press. */
    unlock(): void {
      if (typeof AudioContext === "undefined") return;
      creation ??= createSound().then((created) => {
        sound = created;
        startSequencer();
        applyPause();
      });
      applyPause();
    },
    /** Starts a track, from its beginning unless a section is given. */
    play(newTrack: Track, section = 0): void {
      sound?.instruments.stopAll();
      track = newTrack;
      firstSection = section;
      isPaused = false;
      timer ??= setInterval(tick, timerSeconds * 1000);
      startSequencer();
      this.unlock();
    },
    stop(): void {
      sound?.instruments.stopAll();
      clearInterval(timer);
      timer = undefined;
      track = null;
      sequencer = null;
    },
    setPaused(value: boolean): void {
      isPaused = value;
      applyPause();
    },
  };
}

export type AudioEngine = ReturnType<typeof createAudioEngine>;

/** Prepares the drums, which is possible before sound is allowed. */
export function preloadAudio(): void {
  if (typeof OfflineAudioContext !== "undefined") void drumKit();
}
