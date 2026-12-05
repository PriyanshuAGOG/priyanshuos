import { create } from 'zustand';
import type { ScreenId } from '../config/desk';

/**
 * Scene state machine:
 *   loading → intro → overview ⇄ (focusing → focused → returning) → overview
 * Only `overview` accepts new focus requests; only `focused` accepts `back`.
 */
export type Phase = 'loading' | 'intro' | 'overview' | 'focusing' | 'focused' | 'returning';

export type VictusApp = 'domtu' | 'playground' | 'about' | 'contact' | 'experiments' | 'nightshift';

export type Discovery = 'typed' | 'domtu' | 'shipped' | 'lights';
export const ALL_DISCOVERIES: Discovery[] = ['typed', 'domtu', 'shipped', 'lights'];

interface DeskState {
  phase: Phase;
  focus: ScreenId | null;
  hovered: ScreenId | null;
  /** Monotonic counter → camera rig restarts its tween when it changes. */
  transitionId: number;
  /** Screen power level 0..1 during the intro (per screen). */
  power: Record<ScreenId, number>;

  victusApp: VictusApp | null;
  soundOn: boolean;
  lightsOn: boolean;
  discoveries: Discovery[];
  /** Set briefly when the "domtu" easter egg fires. */
  domtuWink: number;
  mobile: boolean;
  reducedMotion: boolean;

  setPhase: (p: Phase) => void;
  setHovered: (id: ScreenId | null) => void;
  focusScreen: (id: ScreenId) => void;
  back: () => void;
  setPower: (id: ScreenId, v: number) => void;
  openApp: (app: VictusApp | null) => void;
  toggleSound: () => void;
  toggleLights: () => void;
  discover: (d: Discovery) => void;
  wink: () => void;
  setEnv: (e: { mobile: boolean; reducedMotion: boolean }) => void;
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
  focus: null,
  hovered: null,
  transitionId: 0,
  power: { work: 0, takes: 0, victus: 0 },
  victusApp: 'domtu',
  soundOn: false,
  lightsOn: true,
  discoveries: loadDiscoveries(),
  domtuWink: 0,
  mobile: false,
  reducedMotion: false,

  setPhase: (phase) => set({ phase }),
  setHovered: (hovered) => {
    if (get().hovered !== hovered) set({ hovered });
  },
  focusScreen: (id) => {
    const { phase } = get();
    if (phase !== 'overview' && phase !== 'intro') return;
    set((s) => ({ phase: 'focusing', focus: id, hovered: null, transitionId: s.transitionId + 1, power: { work: 1, takes: 1, victus: 1 } }));
  },
  back: () => {
    if (get().phase !== 'focused' && get().phase !== 'focusing') return;
    set((s) => ({ phase: 'returning', transitionId: s.transitionId + 1 }));
  },
  setPower: (id, v) => set((s) => ({ power: { ...s.power, [id]: v } })),
  openApp: (victusApp) => set({ victusApp }),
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
