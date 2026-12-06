import { useEffect, useRef, useState } from 'react';
import { APPS } from '../apps';
import { Icon } from '../icons';
import { useOS, type Display } from '../osStore';

const DISPLAY_NAME: Record<Display, string> = { work: 'Left monitor', victus: 'Laptop', takes: 'Right monitor' };

/**
 * Task Manager. Every number here is measured live in the visitor's browser:
 * frame rate from requestAnimationFrame, memory from the browser where it
 * reports it. Nothing is simulated.
 */
export function TaskManager() {
  const wins = useOS((s) => s.wins);
  const close = useOS((s) => s.close);
  const [fps, setFps] = useState<number[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let t0 = performance.now();
    const tick = (t: number) => {
      frames++;
      if (t - t0 >= 500) {
        const v = Math.round((frames * 1000) / (t - t0));
        setFps((f) => [...f.slice(-59), v]);
        frames = 0;
        t0 = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const w = (c.width = c.clientWidth * 2);
    const h = (c.height = c.clientHeight * 2);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(0, (h * i) / 4);
      g.lineTo(w, (h * i) / 4);
      g.stroke();
    }
    const max = Math.max(60, ...fps);
    g.beginPath();
    fps.forEach((v, i) => {
      const x = (i / 59) * w;
      const y = h - (v / max) * h * 0.92;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.strokeStyle = '#4cc2ff';
    g.lineWidth = 3;
    g.stroke();
    g.lineTo(((fps.length - 1) / 59) * w, h);
    g.lineTo(0, h);
    g.fillStyle = 'rgba(76,194,255,0.15)';
    g.fill();
  }, [fps]);

  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const now = fps[fps.length - 1];

  return (
    <div className="taskmgr">
      <section className="tm-perf">
        <div className="tm-graph">
          <header>
            <strong>Frame rate</strong>
            <span>{now ? `${now} fps` : 'measuring…'}</span>
          </header>
          <canvas ref={canvas} aria-label="Frame rate over the last 30 seconds" />
        </div>
        <dl>
          <div>
            <dt>JS memory</dt>
            <dd>{mem ? `${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'Not reported by this browser'}</dd>
          </div>
          <div>
            <dt>Logical processors</dt>
            <dd>{navigator.hardwareConcurrency || 'Not reported'}</dd>
          </div>
          <div>
            <dt>Device memory</dt>
            <dd>{nav.deviceMemory ? `≈ ${nav.deviceMemory} GB` : 'Not reported'}</dd>
          </div>
          <div>
            <dt>Windows open</dt>
            <dd>{wins.length}</dd>
          </div>
        </dl>
        <p className="muted small">Measured live in your browser, on your machine.</p>
      </section>
      <table className="tm-procs">
        <thead>
          <tr>
            <th>Name</th>
            <th>Display</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {wins.map((w) => (
            <tr key={w.id}>
              <td>
                <Icon name={APPS[w.app].icon} size="1.2em" /> {APPS[w.app].title}
              </td>
              <td>{DISPLAY_NAME[w.display]}</td>
              <td>{w.min ? 'Minimised' : 'Running'}</td>
              <td>
                <button className="ghost" onClick={() => close(w.id)}>
                  End task
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
