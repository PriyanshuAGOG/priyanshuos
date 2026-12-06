import { create } from 'zustand';
import { useDesk } from '../../../state/store';

export type AppId =
  | 'explorer'
  | 'browser'
  | 'notepad'
  | 'terminal'
  | 'settings'
  | 'photos'
  | 'calculator'
  | 'mail'
  | 'recycle'
  | 'domtu'
  | 'about'
  | 'experiments'
  | 'nightshift'
  | 'shipit'
  | 'climb'
  | 'lightsout'
  | 'mines'
  | 'projects'
  | 'takes'
  | 'taskmgr'
  | 'paint'
  | 'webgame';

/**
 * The OS runs on three displays at once: the left LG monitor ('work'), the
 * laptop ('victus') and the right LG monitor ('takes'). Each has its own
 * desktop and taskbar; the monitors open Projects and Takes by default.
 */
export type Display = 'work' | 'victus' | 'takes';
export const DISPLAYS: Display[] = ['work', 'victus', 'takes'];

/** Window rectangles are fractions (0..1) of the desktop area, so they survive any screen size. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Win extends Rect {
  id: number;
  app: AppId;
  display: Display;
  /** App-specific launch argument (a folder path, a URL, a document name…). */
  arg?: string;
  /** Bumped whenever the app is re-launched with a new arg. */
  argRev: number;
  z: number;
  min: boolean;
  max: boolean;
  /** Rect to restore to after un-maximising / un-snapping. */
  restore?: Rect;
}

export type Panel = null | 'start' | 'quick' | 'calendar' | 'notifications' | 'taskview' | 'widgets';

export interface Note {
  id: number;
  title: string;
  body: string;
  at: number;
}

interface OS {
  power: 'on' | 'off' | 'restarting';
  locked: Record<Display, boolean>;
  /** The display the visitor last touched: new windows open there. */
  active: Display;
  /** Which display's Start / quick settings / calendar is open. */
  panelDisplay: Display;
  /** A full-screen game is showing and the visitor reached the bottom edge: the taskbar slides up over it. */
  peek: Display | null;
  wins: Win[];
  focus: number | null;
  zTop: number;
  panel: Panel;
  brightness: number;
  nightLight: boolean;
  volume: number;
  wallpaper: number;
  notes: Note[];
  unread: number;

  launch: (app: AppId, arg?: string, size?: [number, number], display?: Display) => void;
  close: (id: number) => void;
  focusWin: (id: number) => void;
  minimize: (id: number) => void;
  toggleMax: (id: number) => void;
  setRect: (id: number, r: Rect, max?: boolean) => void;
  taskbarClick: (app: AppId, display: Display) => void;
  /** Send a window to another display (it keeps its size and position there). */
  moveTo: (id: number, display: Display) => void;
  setPanel: (p: Panel) => void;
  togglePanel: (p: Exclude<Panel, null>, display?: Display) => void;
  setActive: (d: Display) => void;
  setPeek: (d: Display | null) => void;
  /** Minimise every window on a display (like Win+D). */
  showDesktop: (d: Display) => void;
  /** Open a panel on a specific display (used by gestures and shortcuts). */
  openPanel: (p: Exclude<Panel, null>, d: Display) => void;
  set: (p: Partial<Pick<OS, 'brightness' | 'nightLight' | 'volume' | 'wallpaper' | 'unread'>>) => void;
  unlock: (d: Display) => void;
  /** Locks every display (like locking the PC). */
  lock: () => void;
  shutdown: () => void;
  powerOn: () => void;
  restart: () => void;
  notify: (title: string, body: string) => void;
}

let nextId = 1;

/** Projects on the left monitor, Takes on the right: maximised, as the desk opens. */
const seed = (): Win[] => [
  { id: nextId++, app: 'projects', display: 'work', argRev: 0, x: 0.08, y: 0.06, w: 0.8, h: 0.82, z: 1, min: false, max: true, restore: { x: 0.08, y: 0.06, w: 0.8, h: 0.82 } },
  { id: nextId++, app: 'takes', display: 'takes', argRev: 0, x: 0.1, y: 0.06, w: 0.8, h: 0.82, z: 1, min: false, max: true, restore: { x: 0.1, y: 0.06, w: 0.8, h: 0.82 } },
];
const UNLOCKED_MONITORS: Record<Display, boolean> = { work: false, victus: true, takes: false };

export const useOS = create<OS>((set, get) => ({
  power: 'on',
  locked: { ...UNLOCKED_MONITORS },
  active: 'victus',
  panelDisplay: 'victus',
  peek: null,
  wins: seed(),
  focus: null,
  zTop: 1,
  panel: null,
  brightness: 1,
  nightLight: false,
  volume: 0.6,
  wallpaper: 0,
  notes: [],
  unread: 0,

  launch: (app, arg, size = [0.62, 0.72], display) => {
    const s = get();
    const d = display ?? s.active;
    const existing = s.wins.find((w) => w.app === app && w.display === d);
    const z = s.zTop + 1;
    if (existing) {
      set({
        wins: s.wins.map((w) => (w.id === existing.id ? { ...w, min: false, z, arg: arg ?? w.arg, argRev: arg !== undefined ? w.argRev + 1 : w.argRev } : w)),
        focus: existing.id,
        zTop: z,
        panel: null,
      });
      return;
    }
    const n = s.wins.filter((x) => x.display === d).length % 6;
    const [w, h] = size;
    const win: Win = {
      id: nextId++,
      app,
      display: d,
      arg,
      argRev: 0,
      x: Math.min(1 - w, (1 - w) / 2 - 0.06 + n * 0.025),
      y: Math.min(1 - h, Math.max(0.02, (1 - h) / 2 - 0.04 + n * 0.03)),
      w,
      h,
      z,
      min: false,
      max: false,
    };
    set({ wins: [...s.wins, win], focus: win.id, zTop: z, panel: null });
  },
  close: (id) => {
    const wins = get().wins.filter((w) => w.id !== id);
    const top = [...wins].filter((w) => !w.min).sort((a, b) => b.z - a.z)[0];
    set({ wins, focus: top?.id ?? null });
  },
  focusWin: (id) => {
    const s = get();
    if (s.focus === id && s.wins.find((w) => w.id === id)?.z === s.zTop) return;
    const z = s.zTop + 1;
    set({ wins: s.wins.map((w) => (w.id === id ? { ...w, z, min: false } : w)), focus: id, zTop: z });
  },
  minimize: (id) => {
    const wins = get().wins.map((w) => (w.id === id ? { ...w, min: true } : w));
    const top = wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0];
    set({ wins, focus: top?.id ?? null });
  },
  toggleMax: (id) =>
    set((s) => ({
      wins: s.wins.map((w) => {
        if (w.id !== id) return w;
        if (w.max) return { ...w, max: false, ...(w.restore ?? {}) };
        return { ...w, max: true, restore: { x: w.x, y: w.y, w: w.w, h: w.h } };
      }),
    })),
  setRect: (id, r, max) =>
    set((s) => ({
      wins: s.wins.map((w) => (w.id === id ? { ...w, ...r, max: max ?? false, restore: max ? w.restore ?? { x: w.x, y: w.y, w: w.w, h: w.h } : w.restore } : w)),
    })),
  taskbarClick: (app, display) => {
    const s = get();
    const w = s.wins.find((x) => x.app === app && x.display === display);
    if (!w) return s.launch(app, undefined, undefined, display);
    if (w.min) return s.focusWin(w.id);
    if (s.focus === w.id) return s.minimize(w.id);
    s.focusWin(w.id);
  },
  moveTo: (id, display) => {
    const s = get();
    const z = s.zTop + 1;
    set({ wins: s.wins.map((w) => (w.id === id ? { ...w, display, z, min: false } : w)), focus: id, zTop: z, active: display });
  },
  setPanel: (panel) => set({ panel }),
  togglePanel: (p, display) =>
    set((s) => {
      const d = display ?? s.active;
      const same = s.panel === p && s.panelDisplay === d;
      return { panel: same ? null : p, panelDisplay: d, active: d, unread: p === 'notifications' ? 0 : s.unread };
    }),
  setPeek: (peek) => {
    if (get().peek !== peek) set({ peek });
  },
  showDesktop: (d) => set((s) => ({ wins: s.wins.map((w) => (w.display === d ? { ...w, min: true } : w)), focus: null, panel: null })),
  openPanel: (p, d) => set({ panel: p, panelDisplay: d, active: d }),
  setActive: (active) => {
    if (get().active !== active) set({ active });
  },
  set: (p) => set(p),
  unlock: (d) => set((s) => ({ locked: { ...s.locked, [d]: false } })),
  lock: () => set({ locked: { work: true, victus: true, takes: true }, panel: null }),
  shutdown: () => {
    set({ power: 'off', panel: null, wins: [], focus: null });
    DISPLAYS.forEach((d) => useDesk.getState().setPower(d, 0.04));
  },
  powerOn: () => {
    set({ power: 'restarting' });
    DISPLAYS.forEach((d) => useDesk.getState().setPower(d, 1));
    setTimeout(() => set({ power: 'on', locked: { ...UNLOCKED_MONITORS }, wins: seed() }), 1800);
  },
  restart: () => {
    set({ power: 'restarting', panel: null, wins: [], focus: null });
    setTimeout(() => set({ power: 'on', locked: { ...UNLOCKED_MONITORS }, wins: seed() }), 2200);
  },
  notify: (title, body) =>
    set((s) => ({ notes: [{ id: nextId++, title, body, at: Date.now() }, ...s.notes].slice(0, 12), unread: s.unread + 1 })),
}));
