import { Color } from 'three';
import { create } from 'zustand';
import { keyActivity } from '../state/store';

/**
 * One lighting controller for every RGB device on the desk, like a vendor's
 * lighting app. Default is static white, which keeps the black-and-white theme.
 * Visitors can change it from the HUD, from Settings on the laptop, from the
 * laptop's terminal, or by clicking the keyboard's knob.
 */
export type RgbMode = 'static' | 'breathing' | 'spectrum' | 'wave' | 'reactive' | 'off';
export type RgbZone = 'keyboard' | 'mouse' | 'laptop' | 'monitors' | 'desk' | 'stand';

export const RGB_MODES: { id: RgbMode; label: string }[] = [
  { id: 'static', label: 'Static' },
  { id: 'breathing', label: 'Breathing' },
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'wave', label: 'Wave' },
  { id: 'reactive', label: 'Reactive' },
  { id: 'off', label: 'Off' },
];

export const RGB_ZONES: { id: RgbZone; label: string }[] = [
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'mouse', label: 'Mouse' },
  { id: 'laptop', label: 'Laptop keyboard' },
  { id: 'stand', label: 'Laptop stand' },
  { id: 'monitors', label: 'Monitor backlight' },
  { id: 'desk', label: 'Desk strip' },
];

export const RGB_SWATCHES = ['#ffffff', '#ff2d2d', '#ff7a1a', '#ffd21a', '#2dff6a', '#1ae0ff', '#2d6bff', '#8a3dff', '#ff3dc8'];

interface RgbState {
  mode: RgbMode;
  color: string;
  speed: number;
  brightness: number;
  zones: Record<RgbZone, boolean>;
  set: (p: Partial<Omit<RgbState, 'set' | 'toggleZone' | 'cycleMode' | 'reset'>>) => void;
  toggleZone: (z: RgbZone) => void;
  cycleMode: () => RgbMode;
  reset: () => void;
}

const DEFAULTS = {
  mode: 'static' as RgbMode,
  color: '#ffffff',
  speed: 1,
  brightness: 1,
  zones: { keyboard: true, mouse: true, laptop: true, monitors: true, desk: true, stand: true } as Record<RgbZone, boolean>,
};

const load = () => {
  try {
    const raw = JSON.parse(localStorage.getItem('desk.rgb') || 'null');
    if (raw && RGB_MODES.some((m) => m.id === raw.mode)) return { ...DEFAULTS, ...raw, zones: { ...DEFAULTS.zones, ...raw.zones } };
  } catch {
    /* ignore */
  }
  return DEFAULTS;
};

export const useRgb = create<RgbState>((set, get) => {
  const save = () => {
    const { mode, color, speed, brightness, zones } = get();
    try {
      localStorage.setItem('desk.rgb', JSON.stringify({ mode, color, speed, brightness, zones }));
    } catch {
      /* ignore */
    }
  };
  return {
    ...load(),
    set: (p) => {
      set(p);
      save();
    },
    toggleZone: (z) => {
      set((s) => ({ zones: { ...s.zones, [z]: !s.zones[z] } }));
      save();
    },
    cycleMode: () => {
      const i = RGB_MODES.findIndex((m) => m.id === get().mode);
      const next = RGB_MODES[(i + 1) % RGB_MODES.length].id;
      set({ mode: next });
      save();
      return next;
    },
    reset: () => {
      set(DEFAULTS);
      save();
    },
  };
});

const base = new Color();
const DESK_HALF = 0.8;

/**
 * Colour of an RGB element right now. `x` is its world x position (metres), so
 * wave effects travel across every device on the desk as one. `out` is written
 * in linear space and returned. Returns black when the zone is off.
 */
export function rgbSample(zone: RgbZone, x: number, out: Color, keyGlow = 0): Color {
  const s = useRgb.getState();
  if (s.mode === 'off' || !s.zones[zone]) return out.setRGB(0, 0, 0);
  const t = performance.now() / 1000;
  const sp = s.speed;
  const u = (x + DESK_HALF) / (DESK_HALF * 2);
  base.set(s.color);
  switch (s.mode) {
    case 'static':
      out.copy(base);
      break;
    case 'breathing': {
      const k = 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(t * sp * 1.8));
      out.copy(base).multiplyScalar(k);
      break;
    }
    case 'spectrum':
      out.setHSL((t * sp * 0.08) % 1, 1, 0.5);
      break;
    case 'wave':
      out.setHSL((((u * 0.9 - t * sp * 0.18) % 1) + 1) % 1, 1, 0.5);
      break;
    case 'reactive': {
      const since = (performance.now() - keyActivity.lastAny) / 1000;
      const flash = Math.max(keyGlow, Math.exp(-since * 3) * (zone === 'keyboard' ? 0.25 : 0.8));
      out.copy(base).multiplyScalar(0.06 + 0.94 * flash);
      break;
    }
  }
  return out.multiplyScalar(s.brightness);
}
