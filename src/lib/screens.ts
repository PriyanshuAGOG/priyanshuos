import type { Mesh } from 'three';
import type { ScreenId } from '../config/desk';

/**
 * Bridge between the WebGL scene (which knows where each screen's glass is) and
 * the DOM layer (which holds each screen's live HTML). Mutable on purpose:
 * it is read every frame and must not trigger React renders.
 */
export interface ScreenSlot {
  /** The glass plane. PlaneGeometry(glassW, glassH) facing +z in local space. */
  mesh: Mesh | null;
  /** The DOM host the homography is applied to. */
  el: HTMLDivElement | null;
  glassW: number;
  glassH: number;
  /** CSS size the DOM host is laid out at (set by ScreenLayer). */
  layoutW: number;
  layoutH: number;
  /** When true the host is shown flat (mobile focused) and must not be transformed. */
  flat: boolean;
  /** Last transform written, to skip redundant DOM writes. */
  last: string;
}

export const screenSlots: Record<ScreenId, ScreenSlot> = {
  work: { mesh: null, el: null, glassW: 0, glassH: 0, layoutW: 1280, layoutH: 720, flat: false, last: '' },
  takes: { mesh: null, el: null, glassW: 0, glassH: 0, layoutW: 1280, layoutH: 720, flat: false, last: '' },
  victus: { mesh: null, el: null, glassW: 0, glassH: 0, layoutW: 1280, layoutH: 720, flat: false, last: '' },
  phone: { mesh: null, el: null, glassW: 0, glassH: 0, layoutW: 390, layoutH: 845, flat: false, last: '' },
};
