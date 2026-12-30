/** Short click, to hear the level of the effects while setting it. */
export function playTick(ctx: BaseAudioContext, out: AudioNode): void {
  const now = ctx.currentTime;
  const oscillator = new OscillatorNode(ctx, { type: "triangle", frequency: 1320 });
  oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.06);
  const gain = new GainNode(ctx, { gain: 0.35 });
  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  oscillator.connect(gain).connect(out);
  oscillator.start(now);
  oscillator.stop(now + 0.1);
}
