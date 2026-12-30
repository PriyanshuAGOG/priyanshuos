/**
 * The browser's own speech recognition. Used for two things only: waiting for
 * "Hi Priyanshu" (after the visitor switches that on), and hearing a question
 * when no voice session is available. Some browsers send this audio to their
 * maker's servers, which the UI says before it is switched on.
 */
interface Rec extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
const Ctor = () => {
  const w = window as unknown as Record<string, (new () => Rec) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const canHear = () => !!Ctor();

/** "Priyanshu" the way recognisers tend to write it: Priyanshi, Preanshu, Priyansh, प्रियांशु… */
const NAME = /(p(r|l)?(i|e|ee|y|ai)+y?a+n[a-z]{0,2}h?(u|oo|i|ew|o)?\b|प्रिय[ाा]?[ंँन]*शु?)/i;
const HAIL = /\b(hi+|hey+|hello|hallo|high|ok(ay)?|yo|namaste|hai|wake up)\b|नमस्ते|हाय|हेलो|हैलो/i;

/** If `heard` calls him by name, returns whatever was said after the name; otherwise null. */
export function afterWake(heard: string): string | null {
  const hail = heard.search(HAIL);
  if (hail < 0) return null;
  const rest = heard.slice(hail);
  const m = NAME.exec(rest);
  if (!m || m.index > 24) return null;
  return rest.slice(m.index + m[0].length).replace(/^[\s,.!?]+/, '').trim();
}

/** Keep listening for his name until stopped. */
export function listenForWake(onWake: (rest: string) => void, onFail: (why: 'denied' | 'unsupported') => void): () => void {
  const C = Ctor();
  if (!C) return onFail('unsupported'), () => undefined;
  let on = true;
  let rec: Rec | null = null;
  let quick = 0;
  const run = () => {
    if (!on) return;
    const r = new C();
    rec = r;
    const began = performance.now();
    r.lang = 'en-IN';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      const rest = afterWake(res[0].transcript);
      if (rest === null) return;
      // Give a sentence that carries on after the name time to finish.
      if (!res.isFinal && rest) return;
      on = false;
      r.abort();
      onWake(rest);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        on = false;
        onFail('denied');
      }
    };
    r.onend = () => {
      if (!on) return;
      // Browsers end long sessions by themselves; back off if it keeps failing at once.
      quick = performance.now() - began < 1500 ? quick + 1 : 0;
      if (quick > 6) return (on = false), onFail('unsupported');
      setTimeout(run, 250 * (1 + quick));
    };
    try {
      r.start();
    } catch {
      setTimeout(run, 600);
    }
  };
  run();
  return () => {
    on = false;
    rec?.abort();
  };
}

/** Hear one sentence. Resolves with null when nothing was said. */
export function hearOnce(onPartial: (t: string) => void): { done: Promise<string | null>; stop: () => void } {
  const C = Ctor();
  if (!C) return { done: Promise.reject(new Error('unsupported')), stop: () => undefined };
  const r = new C();
  r.lang = 'en-IN';
  r.continuous = false;
  r.interimResults = true;
  let text = '';
  const done = new Promise<string | null>((ok, no) => {
    r.onresult = (e) => {
      text = Array.from(e.results, (x) => x[0].transcript).join(' ').trim();
      onPartial(text);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') no(new Error('denied'));
    };
    r.onend = () => ok(text || null);
  });
  r.start();
  return { done, stop: () => r.abort() };
}
