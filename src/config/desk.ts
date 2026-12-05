/**
 * THE DESK — physical configuration.
 *
 * ⚠ PROVISIONAL. Every number here is a placeholder derived from typical product
 * specs (24" 16:9 LG monitor, 15.6" HP Victus) and the layout in Priyanshu's concept
 * image. When the real photographs and tape measurements arrive
 * (docs/workstation-reference.md), only this file should need to change.
 *
 * Units: metres. Origin: centre of the desk's front edge at desk-surface height (y = 0).
 * +x right, +y up, −z away from the viewer (toward the wall).
 */

export type ScreenId = 'work' | 'takes' | 'victus';

export const desk = {
  width: 1.6,
  depth: 0.75,
  thickness: 0.032,
  legHeight: 0.74,
  /** Wall plane, a little behind the desk's back edge. */
  wallZ: -0.82,
} as const;

export const mat = { width: 0.9, depth: 0.4, thickness: 0.003, x: 0.02, z: -0.23 } as const;

/** LG 24" 16:9 — active area ≈ 531 × 299 mm. */
export const monitor = {
  glassW: 0.531,
  glassH: 0.299,
  bezel: 0.007,
  chin: 0.016,
  depth: 0.014,
  /** Height of the glass centre above the desk. */
  centreY: 0.3,
  baseW: 0.22,
  baseD: 0.16,
} as const;

export const monitors: Record<'work' | 'takes', { x: number; z: number; yaw: number }> = {
  work: { x: -0.47, z: -0.58, yaw: 0.32 },
  takes: { x: 0.47, z: -0.58, yaw: -0.32 },
};

/**
 * Large laptop cooling stand (fans underneath, not visible). Tilted top plate
 * with a perforated metal deck, front ledges and an RGB rim.
 */
export const stand = {
  width: 0.43,
  depth: 0.32,
  frontH: 0.032,
  /** Deck tilt, raising the back (radians, ~11°). */
  tilt: 0.19,
  thickness: 0.022,
  x: 0,
  z: -0.49,
} as const;

/** HP Victus 15.6" — active area ≈ 344 × 194 mm; sits on the cooling stand. */
export const laptop = {
  glassW: 0.344,
  glassH: 0.194,
  baseW: 0.358,
  baseD: 0.255,
  baseH: 0.022,
  lidH: 0.236,
  lidT: 0.006,
  /** Lid opening angle from horizontal (radians, ~105°). */
  lidAngle: 1.83,
} as const;

/**
 * Desk props. ⚠ Placeholders: Priyanshu asked for props; which ones are really on
 * his desk will come from the photographs. Set `show: false` to remove one.
 */
export const props = {
  headset: { show: true, x: -0.66, z: -0.36, yaw: 0.5 },
  plant: { show: true, x: -0.7, z: -0.68 },
  moonLamp: { show: true, x: 0.68, z: -0.64 },
  mug: { show: true, x: 0.6, z: -0.3 },
  phone: { show: true, x: -0.55, z: -0.12, yaw: -0.25 },
} as const;

/** Tenkeyless gaming keyboard: floating keys over a metal plate, rear feet out (~3°). */
export const keyboard = { x: -0.04, z: -0.17, unit: 0.019, gap: 0.0016, capH: 0.009, plateH: 0.016, tilt: 0.055, backExtra: 0.018 } as const;

export const mouse = { x: 0.37, z: -0.17 } as const;

/** Black & white theme (Priyanshu, 5 Dec 2026): everything black, all light white. */
export const palette = {
  wall: '#141414',
  /** Very dark walnut — still reads as wood, sits inside the black theme. */
  wood: '#2a1f18',
  woodGrain: '#120d0a',
  mat: '#0b0b0b',
  hardware: '#0e0e0f',
  bezel: '#050505',
  keycap: '#101011',
  mouse: '#f2f2f0',
  light: '#ffffff',
  /** Warmish white for the room key light. */
  keyLight: '#fff6ec',
} as const;

/** Design resolution aspect for every screen (all panels are 16:9). */
export const SCREEN_ASPECT = 16 / 9;

export const screenLabels: Record<ScreenId, { device: string; app: string; key: string }> = {
  work: { device: 'LG · left', app: 'Work', key: '1' },
  takes: { device: 'LG · right', app: 'Takes', key: '2' },
  victus: { device: 'HP Victus', app: 'Desktop', key: '3' },
};
