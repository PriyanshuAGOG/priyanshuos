import { create } from 'zustand';
import type { ScreenId } from '../config/desk';

/**
 * Scene state machine:
 *   loading → intro → overview ⇄ (focusing → focused → returning) → overview
 * Only `overview` accepts new focus requests; only `focused` accepts `back`.
 */
export type Phase = 'loading' | 'intro' | 'overview' | 'focusing' | 'focused' | 'returning';

export type Discovery = 'typed' | 'domtu' | 'shipped' | 'lights';
export const ALL_DISCOVERIES: Discovery[] = ['typed', 'domtu', 'shipped', 'lights'];

interface DeskState {
  phase: Phase;
  /** Real loading progress for the opening screen: page → 3D engine → desk built. */
  loadStep: 0 | 1 | 2 | 3;
  focus: ScreenId | null;
  hovered: ScreenId | null;
  /** Monotonic counter → camera rig restarts its tween when it changes. */
  transitionId: number;
  /** Screen power level 0..1 during the intro (per screen). */
  power: Record<ScreenId, number>;

  soundOn: boolean;
  lightsOn: boolean;
  discoveries: Discovery[];
  /** Set briefly when the "domtu" easter egg fires. */
  domtuWink: number;
  mobile: boolean;
  reducedMotion: boolean;
  /** Short status message shown by the HUD (e.g. "Lighting: Wave"). */
  toastMsg: { text: string; id: number } | null;

  setPhase: (p: Phase) => void;
  setLoadStep: (n: 0 | 1 | 2 | 3) => void;
  setHovered: (id: ScreenId | null) => void;
  focusScreen: (id: ScreenId) => void;
  back: () => void;
  setPower: (id: ScreenId, v: number) => void;
  toggleSound: () => void;
  toggleLights: () => void;
  discover: (d: Discovery) => void;
  wink: () => void;
  setEnv: (e: { mobile: boolean; reducedMotion: boolean }) => void;
  toast: (text: string) => void;
}

const loadDiscoveries = (): Discovery[] => {
  try {
    const raw = JSON.parse(localStorage.getItem('desk.discoveries') || '[]');
    return Array.isArray(raw) ? raw.filter((d): d is Discovery => ALL_DISCOVERIES.includes(d)) : [];
  } catch {
    return [];
  }
};

export const useDesk = create<DeskState>((set, get) => ({
  phase: 'loading',
  loadStep: 0,
  focus: null,
  hovered: null,
  transitionId: 0,
  power: { work: 0, takes: 0, victus: 0, phone: 0 },
  soundOn: false,
  lightsOn: true,
  discoveries: loadDiscoveries(),
  domtuWink: 0,
  mobile: false,
  reducedMotion: false,
  toastMsg: null,

  setPhase: (phase) => set({ phase }),
  setLoadStep: (n) => {
    if (n > get().loadStep) set({ loadStep: n });
  },
  setHovered: (hovered) => {
    if (get().hovered !== hovered) set({ hovered });
  },
  focusScreen: (id) => {
    const { phase } = get();
    if (phase !== 'overview' && phase !== 'intro') return;
    set((s) => ({ phase: 'focusing', focus: id, hovered: null, transitionId: s.transitionId + 1, power: { work: 1, takes: 1, victus: 1, phone: 1 } }));
  },
  back: () => {
    if (get().phase !== 'focused' && get().phase !== 'focusing') return;
    set((s) => ({ phase: 'returning', transitionId: s.transitionId + 1 }));
  },
  setPower: (id, v) => set((s) => ({ power: { ...s.power, [id]: v } })),
  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
  toggleLights: () => {
    set((s) => ({ lightsOn: !s.lightsOn }));
    get().discover('lights');
  },
  discover: (d) => {
    const cur = get().discoveries;
    if (cur.includes(d)) return;
    const next = [...cur, d];
    set({ discoveries: next });
    try {
      localStorage.setItem('desk.discoveries', JSON.stringify(next));
    } catch {
      /* private mode — fine */
    }
  },
  wink: () => set((s) => ({ domtuWink: s.domtuWink + 1 })),
  setEnv: (e) => set(e),
  toast: (text) => set((s) => ({ toastMsg: { text, id: (s.toastMsg?.id ?? 0) + 1 } })),
}));

/**
 * Keyboard activity lives outside React state: it changes every keystroke and is
 * read inside the render loop only.
 */
export const keyActivity = {
  /** KeyboardEvent.code → timestamp (ms) of last press; 0 when released. */
  pressed: new Map<string, number>(),
  lastAny: 0,
};
