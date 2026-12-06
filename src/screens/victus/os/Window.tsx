import { useRef, useState, type PointerEvent as RPE, type ReactNode, type RefObject } from 'react';
import { useDesk } from '../../../state/store';
import { Icon, type IconName } from './icons';
import { DISPLAYS, useOS, type Display, type Rect, type Win } from './osStore';

const SCREEN_NAME: Record<Display, string> = { work: 'Left monitor', victus: 'Laptop', takes: 'Right monitor' };
/** Snap layouts offered when hovering the maximise button. */
const LAYOUTS: { name: string; zones: Rect[] }[] = [
  { name: 'Halves', zones: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
  { name: 'Two thirds', zones: [{ x: 0, y: 0, w: 2 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
  { name: 'Thirds', zones: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
  { name: 'Quarters', zones: [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }] },
];

const MIN_W = 0.22;
const MIN_H = 0.2;
type Dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/**
 * A desktop window: drag by the title bar, resize from any edge or corner,
 * snap to the left/right half or maximise by dragging to an edge, double-click
 * the title to maximise. Geometry is stored as fractions of the desktop.
 */
export function Window({
  win,
  title,
  icon,
  desktop,
  onSnapPreview,
  contain,
  children,
}: {
  contain?: boolean;
  win: Win;
  title: string;
  icon: IconName;
  desktop: RefObject<HTMLDivElement | null>;
  onSnapPreview: (r: Rect | null) => void;
  children: ReactNode;
}) {
  const { focusWin, close, minimize, toggleMax, setRect, moveTo } = useOS.getState();
  const [snaps, setSnaps] = useState(false);
  const hoverT = useRef(0);
  const focused = useOS((s) => s.focus === win.id);
  const mobile = useDesk((s) => s.mobile);
  const drag = useRef<{ px: number; py: number; r: Rect; dir: Dir | 'move'; snap: null | 'left' | 'right' | 'max'; wasMax: boolean } | null>(null);

  const max = win.max || mobile;
  const style = max
    ? { left: 0, top: 0, width: '100%', height: '100%', zIndex: win.z }
    : { left: `${win.x * 100}%`, top: `${win.y * 100}%`, width: `${win.w * 100}%`, height: `${win.h * 100}%`, zIndex: win.z };

  const start = (e: RPE, dir: Dir | 'move') => {
    if (mobile || e.button !== 0) return;
    if (dir !== 'move' && win.max) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    focusWin(win.id);
    drag.current = { px: e.clientX, py: e.clientY, r: { x: win.x, y: win.y, w: win.w, h: win.h }, dir, snap: null, wasMax: win.max };
  };

  const move = (e: RPE) => {
    const d = drag.current;
    const box = desktop.current?.getBoundingClientRect();
    if (!d || !box) return;
    const dx = (e.clientX - d.px) / box.width;
    const dy = (e.clientY - d.py) / box.height;
    if (d.dir === 'move') {
      let { x, y } = d.r;
      const { w, h } = d.r;
      if (d.wasMax) {
        // Pulling a maximised window off the top restores it under the pointer.
        if (Math.abs(dx) + Math.abs(dy) < 0.01) return;
        const fx = (d.px - box.left) / box.width;
        x = fx - w / 2;
        y = 0;
        d.wasMax = false;
        d.r = { x, y, w, h };
        d.px = e.clientX;
        d.py = e.clientY;
        setRect(win.id, d.r, false);
        return;
      }
      x = Math.min(1 - 0.08, Math.max(-w + 0.08, x + dx));
      y = Math.min(0.92, Math.max(0, y + dy));
      setRect(win.id, { x, y, w, h }, false);
      const fx = (e.clientX - box.left) / box.width;
      const fy = (e.clientY - box.top) / box.height;
      d.snap = fx < 0.008 ? 'left' : fx > 0.992 ? 'right' : fy < 0.006 ? 'max' : null;
      onSnapPreview(d.snap === 'left' ? { x: 0, y: 0, w: 0.5, h: 1 } : d.snap === 'right' ? { x: 0.5, y: 0, w: 0.5, h: 1 } : d.snap === 'max' ? { x: 0, y: 0, w: 1, h: 1 } : null);
      return;
    }
    let { x, y, w, h } = d.r;
    if (d.dir.includes('e')) w = Math.max(MIN_W, Math.min(1 - x, w + dx));
    if (d.dir.includes('s')) h = Math.max(MIN_H, Math.min(1 - y, h + dy));
    if (d.dir.includes('w')) {
      const nw = Math.max(MIN_W, w - dx);
      x = Math.max(0, x + (w - nw));
      w = nw;
    }
    if (d.dir.includes('n')) {
      const nh = Math.max(MIN_H, h - dy);
      y = Math.max(0, y + (h - nh));
      h = nh;
    }
    setRect(win.id, { x, y, w, h }, false);
  };

  const end = () => {
    const d = drag.current;
    drag.current = null;
    onSnapPreview(null);
    if (!d || d.dir !== 'move' || !d.snap) return;
    const cur = useOS.getState().wins.find((w) => w.id === win.id);
    if (!cur) return;
    const restore = { x: cur.x, y: cur.y, w: cur.w, h: cur.h };
    if (d.snap === 'max') {
      setRect(win.id, restore, false);
      toggleMax(win.id);
    } else setRect(win.id, d.snap === 'left' ? { x: 0, y: 0, w: 0.5, h: 1 } : { x: 0.5, y: 0, w: 0.5, h: 1 }, false);
  };

  return (
    <section
      className={`win${focused ? ' focused' : ''}${max ? ' max' : ''}${win.min ? ' min' : ''}`}
      style={style}
      aria-label={title}
      onPointerDown={() => focusWin(win.id)}
    >
      <header className="win-title" onPointerDown={(e) => start(e, 'move')} onPointerMove={move} onPointerUp={end} onDoubleClick={() => !mobile && toggleMax(win.id)}>
        <Icon name={icon} size="1.15em" />
        <span>{title}</span>
        <div className="win-ctrls" onPointerDown={(e) => e.stopPropagation()}>
          <button aria-label="Minimise" onClick={() => minimize(win.id)}>
            <svg viewBox="0 0 10 10" width="0.7em" height="0.7em">
              <path d="M1 5h8" stroke="currentColor" />
            </svg>
          </button>
          {!mobile && (
            <span
              className="win-maxwrap"
              onMouseEnter={() => {
                clearTimeout(hoverT.current);
                hoverT.current = window.setTimeout(() => setSnaps(true), 450);
              }}
              onMouseLeave={() => {
                clearTimeout(hoverT.current);
                hoverT.current = window.setTimeout(() => setSnaps(false), 250);
              }}
            >
              <button
                aria-label={win.max ? 'Restore' : 'Maximise'}
                onClick={() => {
                  setSnaps(false);
                  toggleMax(win.id);
                }}
              >
                <svg viewBox="0 0 10 10" width="0.7em" height="0.7em">
                  {win.max ? <path d="M3 1h6v6M1 3h6v6H1z" fill="none" stroke="currentColor" /> : <rect x="1" y="1" width="8" height="8" rx="1" fill="none" stroke="currentColor" />}
                </svg>
              </button>
              {snaps && (
                <div className="win-snaps" role="menu" aria-label="Snap layouts">
                  <div className="ws-layouts">
                    {LAYOUTS.map((l) => (
                      <div key={l.name} className="ws-layout" title={l.name}>
                        {l.zones.map((z, i) => (
                          <button
                            key={i}
                            role="menuitem"
                            aria-label={`${l.name}, zone ${i + 1}`}
                            style={{ left: `${z.x * 100}%`, top: `${z.y * 100}%`, width: `${z.w * 100}%`, height: `${z.h * 100}%` }}
                            onClick={() => {
                              setSnaps(false);
                              setRect(win.id, z, false);
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className="ws-move">
                    <span>Move to</span>
                    {DISPLAYS.filter((d) => d !== win.display).map((d) => (
                      <button
                        key={d}
                        role="menuitem"
                        onClick={() => {
                          setSnaps(false);
                          moveTo(win.id, d);
                        }}
                      >
                        {SCREEN_NAME[d]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </span>
          )}
          <button className="close" aria-label="Close" onClick={() => close(win.id)}>
            <svg viewBox="0 0 10 10" width="0.7em" height="0.7em">
              <path d="M1 1l8 8M9 1 1 9" stroke="currentColor" />
            </svg>
          </button>
        </div>
      </header>
      <div className={`win-content${contain ? ' contain' : ''}`}>{children}</div>
      {!max &&
        (['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as Dir[]).map((d) => (
          <div key={d} className={`win-rs rs-${d}`} onPointerDown={(e) => start(e, d)} onPointerMove={move} onPointerUp={end} />
        ))}
    </section>
  );
}
