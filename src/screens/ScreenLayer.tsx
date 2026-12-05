import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SCREEN_ASPECT, screenLabels, type ScreenId } from '../config/desk';
import { screenBox } from '../lib/homography';
import { screenSlots } from '../lib/screens';
import { useDesk } from '../state/store';
import { TakesApp } from './takes/TakesApp';
import { VictusOS } from './victus/VictusOS';
import { WorkApp } from './work/WorkApp';

const IDS: ScreenId[] = ['work', 'takes', 'victus'];

/** Design size on mobile, where the viewport box would be too small to lay out a desktop UI. */
const MOBILE_DESIGN = { w: 1280, h: 720 };

function useViewport() {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

/**
 * The live HTML of every screen. It sits *under* the WebGL canvas and shows
 * through the holes the glass meshes punch. The Director writes each host's
 * transform every frame. Once a screen is fully focused, this layer is raised
 * above the canvas so it can be used like a normal page.
 */
export function ScreenLayer() {
  const phase = useDesk((s) => s.phase);
  const focus = useDesk((s) => s.focus);
  const mobile = useDesk((s) => s.mobile);
  const vp = useViewport();
  const box = screenBox(vp.w, vp.h, SCREEN_ASPECT);
  const layout = mobile ? MOBILE_DESIGN : { w: box.w, h: box.h };
  const raised = phase === 'focused';

  return (
    <div className={`screen-layer${raised ? ' raised' : ''}`}>
      {IDS.map((id) => (
        <ScreenHost key={id} id={id} w={layout.w} h={layout.h} active={raised && focus === id} flat={mobile && raised && focus === id} />
      ))}
    </div>
  );
}

function ScreenHost({ id, w, h, active, flat }: { id: ScreenId; w: number; h: number; active: boolean; flat: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const slot = screenSlots[id];
    slot.el = ref.current;
    slot.layoutW = w;
    slot.layoutH = h;
    slot.flat = flat;
    slot.last = '';
    if (flat && ref.current) {
      ref.current.style.transform = '';
      ref.current.style.visibility = '';
    }
    return () => {
      slot.el = null;
    };
  }, [id, w, h, flat]);

  // Move keyboard focus into the screen when it becomes the page.
  useEffect(() => {
    if (active) ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [active]);

  const label = screenLabels[id];
  return (
    <div
      ref={ref}
      className={`screen-host screen-${id}${flat ? ' flat' : ''}${active ? ' active' : ''}`}
      style={flat ? undefined : { width: w, height: h }}
      inert={!active}
      aria-hidden={!active}
      role="region"
      aria-label={`${label.app} — ${label.device}`}
    >
      {id === 'work' && <WorkApp />}
      {id === 'takes' && <TakesApp />}
      {id === 'victus' && <VictusOS />}
    </div>
  );
}
