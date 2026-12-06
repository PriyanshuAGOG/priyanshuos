import { useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Plane, Vector3, type Group } from 'three';
import { desk } from '../config/desk';
import { dragGuard, useProps, type PropId } from '../state/props';
import { useDesk } from '../state/store';
import { damp } from './rig';

const floor = new Plane(new Vector3(0, 1, 0), 0);
const hit = new Vector3();
const DRAG_START = 0.004; // metres before a press becomes a drag

/**
 * Lets a visitor pick an object up and slide it around the desk. A press that
 * doesn't move is a click (onTap). The object lifts slightly while held.
 */
export function Draggable({ id, radius, onTap, children }: { id: PropId; radius: number; onTap?: () => void; children: ReactNode }) {
  const pos = useProps((s) => s.pos[id]);
  const g = useRef<Group>(null);
  const st = useRef<{ ox: number; oz: number; sx: number; sz: number; moved: boolean } | null>(null);
  const lift = useRef(0);

  useFrame((_, dt) => {
    lift.current = damp(lift.current, st.current?.moved ? 0.018 : 0, 14, dt);
    if (g.current) g.current.position.y = lift.current;
  });

  const canTouch = () => useDesk.getState().phase === 'overview';

  const down = (e: ThreeEvent<PointerEvent>) => {
    if (!canTouch() || e.button !== 0) return;
    e.stopPropagation();
    (e.target as unknown as { setPointerCapture: (id: number) => void }).setPointerCapture(e.pointerId);
    if (!e.ray.intersectPlane(floor, hit)) return;
    st.current = { ox: pos.x - hit.x, oz: pos.z - hit.z, sx: hit.x, sz: hit.z, moved: false };
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const s = st.current;
    if (!s || !e.ray.intersectPlane(floor, hit)) return;
    e.stopPropagation();
    if (!s.moved && Math.hypot(hit.x - s.sx, hit.z - s.sz) < DRAG_START) return;
    s.moved = true;
    document.body.style.cursor = 'grabbing';
    const half = desk.width / 2 - radius - 0.01;
    const x = Math.max(-half, Math.min(half, hit.x + s.ox));
    const z = Math.max(-desk.depth + radius + 0.08, Math.min(-radius - 0.02, hit.z + s.oz));
    useProps.getState().move(id, x, z);
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    const s = st.current;
    st.current = null;
    if (!s) return;
    e.stopPropagation();
    (e.target as unknown as { releasePointerCapture: (id: number) => void }).releasePointerCapture?.(e.pointerId);
    document.body.style.cursor = 'grab';
    if (s.moved) dragGuard.until = performance.now() + 250;
    else onTap?.();
  };

  return (
    <group position={[pos.x, 0, pos.z]}>
      <group
        ref={g}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerOver={(e) => {
          if (!canTouch()) return;
          e.stopPropagation();
          document.body.style.cursor = 'grab';
        }}
        onPointerOut={() => !st.current && (document.body.style.cursor = '')}
      >
        {children}
      </group>
    </group>
  );
}
