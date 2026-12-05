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
  | 'mines';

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

export type Panel = null | 'start' | 'quick' | 'calendar' | 'notifications';

export interface Note {
  id: number;
  title: string;
  body: string;
  at: number;
}

interface OS {
  power: 'on' | 'off' | 'restarting';
  locked: boolean;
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

  launch: (app: AppId, arg?: string, size?: [number, number]) => void;
  close: (id: number) => void;
  focusWin: (id: number) => void;
  minimize: (id: number) => void;
  toggleMax: (id: number) => void;
  setRect: (id: number, r: Rect, max?: boolean) => void;
  taskbarClick: (app: AppId) => void;
  setPanel: (p: Panel) => void;
  togglePanel: (p: Exclude<Panel, null>) => void;
  set: (p: Partial<Pick<OS, 'brightness' | 'nightLight' | 'volume' | 'wallpaper' | 'unread'>>) => void;
  unlock: () => void;
  lock: () => void;
  shutdown: () => void;
  powerOn: () => void;
  restart: () => void;
  notify: (title: string, body: string) => void;
}

let nextId = 1;

export const useOS = create<OS>((set, get) => ({
  power: 'on',
  locked: true,
  wins: [],
  focus: null,
  zTop: 1,
  panel: null,
  brightness: 1,
  nightLight: false,
  volume: 0.6,
  wallpaper: 0,
  notes: [],
  unread: 0,

  launch: (app, arg, size = [0.62, 0.72]) => {
    const s = get();
    const existing = s.wins.find((w) => w.app === app);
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
    const n = s.wins.length % 6;
    const [w, h] = size;
    const win: Win = {
      id: nextId++,
      app,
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
  taskbarClick: (app) => {
    const s = get();
    const w = s.wins.find((x) => x.app === app);
    if (!w) return s.launch(app);
    if (w.min) return s.focusWin(w.id);
    if (s.focus === w.id) return s.minimize(w.id);
    s.focusWin(w.id);
  },
  setPanel: (panel) => set({ panel }),
  togglePanel: (p) => set((s) => ({ panel: s.panel === p ? null : p, unread: p === 'notifications' ? 0 : s.unread })),
  set: (p) => set(p),
  unlock: () => set({ locked: false }),
  lock: () => set({ locked: true, panel: null }),
  shutdown: () => {
    set({ power: 'off', panel: null, wins: [], focus: null });
    useDesk.getState().setPower('victus', 0.04);
  },
  powerOn: () => {
    set({ power: 'restarting' });
    useDesk.getState().setPower('victus', 1);
    setTimeout(() => set({ power: 'on', locked: true }), 1800);
  },
  restart: () => {
    set({ power: 'restarting', panel: null, wins: [], focus: null });
    setTimeout(() => set({ power: 'on', locked: true }), 2200);
  },
  notify: (title, body) =>
    set((s) => ({ notes: [{ id: nextId++, title, body, at: Date.now() }, ...s.notes].slice(0, 12), unread: s.unread + 1 })),
}));
