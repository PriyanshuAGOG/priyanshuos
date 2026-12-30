/**
 * Turns speech into mouth shapes.
 *
 * Two sources are blended:
 *  - the *sound* (volume and spectrum of what is playing) decides how far the mouth opens and exactly when;
 *  - the *letters* being spoken, when the voice service sends their timings, decide which shape it makes.
 * With no letter timings the spectrum picks the shape on its own.
 */
export type Viseme = 'sil' | 'PP' | 'FF' | 'TH' | 'DD' | 'kk' | 'CH' | 'SS' | 'nn' | 'RR' | 'aa' | 'E' | 'I' | 'O' | 'U';

/** Oculus viseme → ARKit face shapes. Used by avatars without ready-made viseme shapes. */
export const VISEME_SHAPES: Record<Viseme, Record<string, number>> = {
  sil: {},
  PP: { mouthRollLower: 0.35, mouthRollUpper: 0.45, mouthPucker: 0.08 },
  FF: { mouthRollLower: 0.85, mouthUpperUp: 0.35, jawOpen: 0.05 },
  TH: { jawOpen: 0.2, tongueOut: 0.7, mouthLowerDown: 0.25, mouthUpperUp: 0.12 },
  DD: { jawOpen: 0.17, tongueOut: 0.45, mouthLowerDown: 0.32, mouthUpperUp: 0.15 },
  kk: { jawOpen: 0.24, mouthLowerDown: 0.22, mouthUpperUp: 0.12 },
  CH: { jawOpen: 0.12, mouthFunnel: 0.55, mouthPucker: 0.2 },
  SS: { jawOpen: 0.06, mouthStretch: 0.35, mouthLowerDown: 0.42, mouthUpperUp: 0.2 },
  nn: { jawOpen: 0.13, tongueOut: 0.4, mouthLowerDown: 0.24, mouthUpperUp: 0.1 },
  RR: { jawOpen: 0.17, mouthFunnel: 0.38, mouthPucker: 0.12 },
  aa: { jawOpen: 0.68, mouthLowerDown: 0.22, mouthUpperUp: 0.2 },
  E: { jawOpen: 0.36, mouthStretch: 0.3, mouthLowerDown: 0.3, mouthUpperUp: 0.2 },
  I: { jawOpen: 0.2, mouthStretch: 0.42, mouthSmile: 0.18, mouthLowerDown: 0.32, mouthUpperUp: 0.18 },
  O: { jawOpen: 0.46, mouthFunnel: 0.6, mouthPucker: 0.18 },
  U: { jawOpen: 0.16, mouthPucker: 0.72, mouthFunnel: 0.25 },
};

const LETTER: Record<string, Viseme> = {
  a: 'aa', b: 'PP', c: 'kk', d: 'DD', e: 'E', f: 'FF', g: 'kk', h: 'kk', i: 'I', j: 'CH', k: 'kk', l: 'nn', m: 'PP', n: 'nn',
  o: 'O', p: 'PP', q: 'kk', r: 'RR', s: 'SS', t: 'DD', u: 'U', v: 'FF', w: 'U', x: 'SS', y: 'I', z: 'SS',
};

/** Letter → mouth shape, covering English and Devanagari (he may answer in Hindi). */
export function visemeFor(text: string, i: number): Viseme {
  const c = text[i]?.toLowerCase() ?? '';
  const n = text[i + 1]?.toLowerCase() ?? '';
  if (c === 't' && n === 'h') return 'TH';
  if ((c === 's' || c === 'c') && n === 'h') return 'CH';
  if (c === 'o' && (n === 'o' || n === 'u')) return 'U';
  if (c === 'e' && n === 'e') return 'I';
  const hit = LETTER[c];
  if (hit) return hit;
  const u = c.charCodeAt(0);
  if (u >= 0x0900 && u <= 0x097f) {
    if ('पफबभम'.includes(c)) return 'PP';
    if ('वॉ'.includes(c)) return 'FF';
    if ('तथदधटठडढ'.includes(c)) return 'DD';
    if ('नणल'.includes(c)) return 'nn';
    if ('चछजझश'.includes(c)) return 'CH';
    if ('सष'.includes(c)) return 'SS';
    if ('र'.includes(c)) return 'RR';
    if ('िीइई'.includes(c)) return 'I';
    if ('ुूउऊ'.includes(c)) return 'U';
    if ('ोौओऔ'.includes(c)) return 'O';
    if ('ेैएऐ'.includes(c)) return 'E';
    return 'aa';
  }
  return 'sil';
}

interface Cue {
  at: number;
  end: number;
  v: Viseme;
}

export class LipSync {
  private cues: Cue[] = [];
  private queueEnd = 0;
  private level = 0;
  /** Smoothed loudness 0..1: the rest of the body uses it for emphasis. */
  get energy() {
    return this.level;
  }

  clear() {
    this.cues = [];
    this.queueEnd = 0;
  }

  /** Timings from the voice service. Chunks arrive ahead of playback, back to back. */
  pushAlignment(chars: string[], startsMs: number[], dursMs: number[], now: number) {
    const base = Math.max(this.queueEnd, now + 40);
    const text = chars.join('');
    let end = base;
    chars.forEach((_, i) => {
      const at = base + (startsMs[i] ?? 0);
      const e = at + Math.max(40, dursMs[i] ?? 60);
      this.cues.push({ at, end: e, v: visemeFor(text, i) });
      end = Math.max(end, e);
    });
    this.queueEnd = end;
    if (this.cues.length > 4000) this.cues.splice(0, 2000);
  }

  /** Text shown without sound: mouth it at reading speed so he still looks alive. Returns the duration in ms. */
  mime(text: string, now: number, msPerChar = 46) {
    this.clear();
    let t = now;
    [...text].forEach((ch, i) => {
      const d = /[.!?]/.test(ch) ? 260 : /[,;:—]/.test(ch) ? 150 : msPerChar;
      this.cues.push({ at: t, end: t + d, v: visemeFor(text, i) });
      t += d;
    });
    this.queueEnd = t;
    return t - now;
  }

  /**
   * Current mouth shape. `volume` 0..1 and `spectrum` come from the live audio;
   * pass `null` volume when miming silently.
   */
  sample(now: number, volume: number | null, spectrum: Uint8Array | null, dt: number): { v: Viseme; next: Viseme; mix: number; open: number } {
    while (this.cues.length && this.cues[0].end < now - 60) this.cues.shift();
    let i = 0;
    while (i < this.cues.length && this.cues[i].end <= now) i++;
    const cur = this.cues[i];
    const live = cur && cur.at <= now ? cur : null;

    const target = volume === null ? (live && live.v !== 'sil' ? 0.62 : 0) : Math.min(1, volume * 3.2);
    const rate = target > this.level ? 28 : 13;
    this.level += (target - this.level) * (1 - Math.exp(-rate * dt));

    let v: Viseme = 'sil';
    let next: Viseme = 'sil';
    let mix = 0;
    if (live) {
      v = live.v;
      next = this.cues[i + 1]?.v ?? 'sil';
      mix = Math.max(0, (now - (live.at + live.end) / 2) / Math.max(30, live.end - live.at));
    } else if (volume !== null && spectrum && this.level > 0.06) {
      v = fromSpectrum(spectrum);
      next = v;
    }
    // Lips must actually meet for p, b and m, however loud the word is.
    const open = v === 'PP' || v === 'FF' ? 1 : volume === null ? Math.min(1, this.level * 1.3) : Math.min(1, this.level * 1.45);
    return { v, next, mix: Math.min(1, mix), open: v === 'sil' ? 0 : open };
  }
}

/** Rough vowel guess from where the energy sits (bins cover about 100 Hz – 8 kHz). */
function fromSpectrum(s: Uint8Array): Viseme {
  const n = s.length;
  if (!n) return 'aa';
  const band = (a: number, b: number) => {
    let sum = 0;
    const i0 = Math.floor(((a - 100) / 7900) * n);
    const i1 = Math.max(i0 + 1, Math.floor(((b - 100) / 7900) * n));
    for (let i = i0; i < i1 && i < n; i++) sum += s[i];
    return sum / (i1 - i0);
  };
  const low = band(150, 500);
  const mid = band(500, 1100);
  const high = band(1600, 2900);
  const hiss = band(4500, 7800);
  const total = low + mid + high + hiss + 1;
  if (hiss / total > 0.36) return 'SS';
  if (high / total > 0.3) return mid > low * 0.8 ? 'E' : 'I';
  if (mid / total > 0.36) return 'aa';
  if (low / total > 0.5) return 'U';
  return 'O';
}
