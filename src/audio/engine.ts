import { config } from "../game/config";
import type { Cue, SkiingSound } from "./cues";
import type { Mix } from "./director";
import { renderDrumKit } from "./drum-kit";
import { createInstruments } from "./instruments";
import { createMixer, type PlayerLevels } from "./mixer";
import { createSequencer, type Sequencer } from "./sequencer";
import { createSfx } from "./sfx";
import { useAudioStore } from "./store";
import type { Drum, Layer, Track } from "./track";

const { lookaheadSeconds, timerSeconds } = config.audio;

/** Leaves time to fade out the previous track, and to prepare the first notes. */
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
  const sfx = createSfx(ctx, mixer);
  const instruments = createInstruments(ctx, mixer, await drumKit());
  return { ctx, analyser, mixer, sfx, instruments };
}

let kit: ReturnType<typeof renderDrumKit> | undefined;
const drumKit = () => (kit ??= renderDrumKit());

/** Plays tracks. The sound itself is only created once the browser allows it. */
export function createAudioEngine() {
  let sound: Awaited<ReturnType<typeof createSound>> | undefined;
  let creation: Promise<void> | undefined;
  let track: Track | null = null;
  let firstSection = 0;
  let sequencer: Sequencer | null = null;
  let mix: Mix | null = null;
  let levels: PlayerLevels = config.audio.playerLevels;
  let isSuspended = false;
  /** When a tape stop reaches silence. */
  let silenceTime = Infinity;
  let timer: ReturnType<typeof setInterval> | undefined;
  const mutedLayers = new Set<Layer>();

  const stopTimer = () => {
    clearInterval(timer);
    timer = undefined;
  };

  const tick = () => {
    if (!sound || isSuspended) return;
    const { currentTime } = sound.ctx;
    if (currentTime >= silenceTime) {
      sound.instruments.stopAll();
      sequencer = null;
      stopTimer();
    } else if (levels.global > 0 && levels.music > 0) {
      sequencer?.tick(currentTime);
    }
  };

  function startSequencer(): void {
    if (!sound || !track) return;
    const { ctx, mixer, instruments } = sound;
    const startTime = ctx.currentTime + START_DELAY_SECONDS;
    mixer.cutUntil(startTime - 0.02);
    instruments.stopAll(startTime - 0.03);
    mixer.setTrack(track.tempo, track.root);
    instruments.setColor(track.color);
    sequencer = createSequencer(track, startTime, {
      lookaheadSeconds,
      firstSection,
      getArrangement: () => mix?.arrangement ?? "normal",
      play: (note, time, stepSeconds) => {
        if (mutedLayers.has(note.layer) || (mix && !mix.layers.includes(note.layer))) return;
        instruments.play(note, time, stepSeconds);
      },
    });
    tick();
  }

  /** Until the first click or key press, browsers ignore this. */
  function applySuspension(): void {
    if (!sound) return;
    const change = isSuspended ? sound.ctx.suspend() : sound.ctx.resume();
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
        if (mix) sound.mixer.setMix(mix);
        sound.mixer.setPlayerLevels(levels);
        startSequencer();
        applySuspension();
      });
      applySuspension();
    },
    /** Starts a track, from its beginning unless a section is given. */
    play(newTrack: Track, section = 0): void {
      track = newTrack;
      firstSection = section;
      silenceTime = Infinity;
      timer ??= setInterval(tick, timerSeconds * 1000);
      startSequencer();
    },
    stop(): void {
      sound?.instruments.stopAll();
      stopTimer();
      track = null;
      sequencer = null;
    },
    /** Slows the music down to silence. */
    tapeStop(): void {
      // If the sound is allowed later, it must not start this track.
      track = null;
      if (sound && sequencer) silenceTime = sound.mixer.tapeStop();
    },
    /** Can be called every frame. */
    setMix(newMix: Mix): void {
      mix = newMix;
      sound?.mixer.setMix(mix);
    },
    setPlayerLevels(newLevels: PlayerLevels): void {
      levels = newLevels;
      sound?.mixer.setPlayerLevels(levels);
    },
    /** Stops everything where it is, while the page is hidden. */
    setSuspended(value: boolean): void {
      isSuspended = value;
      applySuspension();
    },
    /** Plays a drum of the music right now. */
    hit(drum: Drum): void {
      sound?.instruments.play(
        { layer: "drums", step: 0, drum, velocity: 1, pitch: 0, isReversed: false, hasEcho: true },
        sound.ctx.currentTime,
        0,
      );
    },
    /** Plays a sound effect. */
    playCue(cue: Cue): void {
      // While the sound is blocked, effects would pile up and all start together.
      if (!sound || sound.ctx.state !== "running") return;
      if (levels.global === 0 || levels.effects === 0) return;
      sound.sfx.play(cue);
      if (cue.type === "crash") sound.mixer.dipMusic(0.35);
      if (cue.type === "roar") sound.mixer.dipMusic(1);
    },
    /** Can be called every frame. */
    setSkiing(skiing: SkiingSound): void {
      sound?.sfx.setSkiing(skiing);
    },
  };
}

export type AudioEngine = ReturnType<typeof createAudioEngine>;

/** Prepares the drums, which is possible before sound is allowed. */
export function preloadAudio(): void {
  if (typeof OfflineAudioContext !== "undefined") void drumKit();
}
