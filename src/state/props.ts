import { create } from 'zustand';
import { props } from '../config/desk';

export type PropId = 'headset' | 'plant' | 'moonLamp' | 'mug' | 'phone';

interface PropsState {
  pos: Record<PropId, { x: number; z: number }>;
  headsetOn: boolean;
  lampOn: boolean;
  /** Coffee left in the mug, 0..1. */
  coffee: number;
  move: (id: PropId, x: number, z: number) => void;
  set: (p: Partial<Pick<PropsState, 'headsetOn' | 'lampOn' | 'coffee'>>) => void;
}

/** Where the movable props are right now (visitors can drag them around the desk). */
export const useProps = create<PropsState>((set) => ({
  pos: {
    headset: { x: props.headset.x, z: props.headset.z },
    plant: { x: props.plant.x, z: props.plant.z },
    moonLamp: { x: props.moonLamp.x, z: props.moonLamp.z },
    mug: { x: props.mug.x, z: props.mug.z },
    phone: { x: props.phone.x, z: props.phone.z },
  },
  headsetOn: false,
  lampOn: true,
  coffee: 1,
  move: (id, x, z) => set((s) => ({ pos: { ...s.pos, [id]: { x, z } } })),
  set: (p) => set(p),
}));

/** A drag just ended: swallow the click that the browser fires right after it. */
export const dragGuard = { until: 0 };
