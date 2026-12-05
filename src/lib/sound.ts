import { useDesk } from '../state/store';

/**
 * Tiny synthesised UI sounds (no audio files). Silent unless the visitor has
 * turned sound on — sound is off by default.
 */
let ctx: AudioContext | null = null;
let master = 0.6;
/** Master volume 0..1 (set by the laptop's volume slider). */
export const setVolume = (v: number) => {
  master = v;
};

export function blip(freq = 880, dur = 0.05, gain = 0.04) {
  if (!useDesk.getState().soundOn) return;
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = freq;
    if (master <= 0) return;
    g.gain.setValueAtTime(gain * master * 1.6, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {
    /* audio unavailable — stay silent */
  }
}

/** A short mechanical key click. */
export const keyClick = () => blip(1800 + Math.random() * 400, 0.018, 0.025);
