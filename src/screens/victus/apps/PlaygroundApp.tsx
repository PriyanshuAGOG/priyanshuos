import { useEffect, useRef, useState } from 'react';
import { blip } from '../../../lib/sound';
import { useDesk } from '../../../state/store';

/**
 * SHIP IT — an original one-button runner. You are a build on its way to
 * production. Jump the bugs. Distance moves the build through
 * build → test → deploy → shipped.
 */
const W = 960;
const H = 320;
const GROUND = 262;
const STAGES = [
  { at: 0, name: 'build' },
  { at: 250, name: 'test' },
  { at: 600, name: 'deploy' },
  { at: 1000, name: 'shipped' },
];

interface Bug {
  x: number;
  w: number;
  y: number;
  fly: boolean;
}

type Mode = 'ready' | 'run' | 'over';

export function PlaygroundApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('ready');
  const [best, setBest] = useState(() => Number(localStorage.getItem('shipit.best') || 0));
  const g = useRef({ y: 0, vy: 0, speed: 380, dist: 0, bugs: [] as Bug[], next: 600, t: 0, shippedOnce: false });

  const jump = () => {
    if (mode !== 'run') return start();
    const s = g.current;
    if (s.y === 0) {
      s.vy = 860;
      blip(660, 0.06);
    }
  };

  const start = () => {
    g.current = { y: 0, vy: 0, speed: 380, dist: 0, bugs: [], next: 700, t: 0, shippedOnce: false };
    setMode('run');
  };

  // Draw loop
  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const s = g.current;
      if (mode === 'run') {
        s.t += dt;
        s.speed = Math.min(900, 380 + s.t * 14);
        s.dist += (s.speed * dt) / 10;
        // physics
        s.vy -= 2700 * dt;
        s.y = Math.max(0, s.y + s.vy * dt);
        if (s.y === 0) s.vy = 0;
        // bugs
        for (const b of s.bugs) b.x -= s.speed * dt;
        s.bugs = s.bugs.filter((b) => b.x + b.w > -10);
        s.next -= s.speed * dt;
        if (s.next <= 0) {
          const fly = s.dist > 250 && Math.random() < 0.28;
          const w = fly ? 30 : 20 + Math.round(Math.random() * 2) * 16;
          s.bugs.push({ x: W + 20, w, y: fly ? 58 : 0, fly });
          s.next = s.speed * (0.55 + Math.random() * 0.65) + 160;
        }
        // collision: player box x 90..120, y from ground s.y .. s.y+30
        const px = 90;
        const pw = 30;
        const ph = 30;
        for (const b of s.bugs) {
          const bh = b.fly ? 18 : 22;
          const overlapX = b.x < px + pw - 4 && b.x + b.w > px + 4;
          const overlapY = s.y < b.y + bh - 3 && s.y + ph > b.y + 3;
          if (overlapX && overlapY) {
            const score = Math.floor(s.dist);
            if (score > best) {
              setBest(score);
              try {
                localStorage.setItem('shipit.best', String(score));
              } catch {
                /* ignore */
              }
            }
            blip(140, 0.25, 0.06);
            setMode('over');
            break;
          }
        }
        if (s.dist >= 1000 && !s.shippedOnce) {
          s.shippedOnce = true;
          blip(1320, 0.12);
          useDesk.getState().discover('shipped');
        }
      }

      // ---- render (monochrome)
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND + 0.5);
      ctx.lineTo(W, GROUND + 0.5);
      ctx.stroke();
      // ground ticks scroll
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      const off = (s.dist * 10) % 40;
      for (let x = -off; x < W; x += 40) ctx.fillRect(x, GROUND + 10, 14, 2);

      // stage markers
      const stage = [...STAGES].reverse().find((st) => s.dist >= st.at) ?? STAGES[0];
      ctx.font = '600 13px "JetBrains Mono Variable", monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.textAlign = 'left';
      STAGES.forEach((st, i) => {
        const on = s.dist >= st.at;
        ctx.globalAlpha = on ? 1 : 0.35;
        ctx.fillText(`${i ? '→ ' : ''}${st.name}`, 24 + i * 108, 30);
      });
      ctx.globalAlpha = 1;
      ctx.textAlign = 'right';
      ctx.fillText(`${String(Math.floor(s.dist)).padStart(5, '0')}   best ${String(best).padStart(5, '0')}`, W - 24, 30);

      // player: a parcel (the build)
      const py = GROUND - 30 - s.y;
      ctx.fillStyle = '#fff';
      ctx.fillRect(90, py, 30, 30);
      ctx.fillStyle = '#050505';
      ctx.fillRect(103, py, 4, 30);
      ctx.fillRect(90, py + 13, 30, 4);

      // bugs
      ctx.fillStyle = '#fff';
      for (const b of s.bugs) {
        const by = GROUND - b.y - (b.fly ? 18 : 22);
        const n = Math.max(1, Math.round(b.w / 18));
        for (let i = 0; i < n; i++) {
          const cx = b.x + (b.w / n) * (i + 0.5);
          ctx.beginPath();
          ctx.ellipse(cx, by + 12, 8, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          const leg = Math.sin(now / 60 + i) * 2;
          for (const d of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(cx + d * 6, by + 8);
            ctx.lineTo(cx + d * 12, by + 4 + leg);
            ctx.moveTo(cx + d * 7, by + 15);
            ctx.lineTo(cx + d * 13, by + 19 - leg);
            ctx.stroke();
          }
          if (b.fly) {
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.ellipse(cx, by + 1, 10, 4, Math.sin(now / 40) * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }

      // overlay text
      if (mode !== 'run') {
        ctx.fillStyle = 'rgba(5,5,5,0.72)';
        ctx.fillRect(0, 60, W, 150);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '400 44px "Instrument Serif", serif';
        ctx.fillText(mode === 'ready' ? 'Ship It' : 'Bug in production.', W / 2, 128);
        ctx.font = '500 14px "Inter Variable", sans-serif';
        ctx.fillText(
          mode === 'ready' ? 'Get the build to production. Space, ↑, click or tap to jump.' : `Reached ${stage.name} · ${Math.floor(s.dist)} — press Space to rebuild`,
          W / 2,
          166,
        );
      } else if (stage.name === 'shipped') {
        ctx.textAlign = 'center';
        ctx.font = '400 30px "Instrument Serif", serif';
        ctx.globalAlpha = Math.max(0, 1 - (s.dist - 1000) / 120);
        ctx.fillText('Shipped. Keep going.', W / 2, 120);
        ctx.globalAlpha = 1;
      }

      if (mode === 'run') raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode, best]);

  // Take keyboard focus as soon as the game opens, so Space works straight away.
  useEffect(() => {
    wrapRef.current?.focus({ preventScroll: true });
  }, []);

  // Pause if the visitor leaves the screen.
  const phase = useDesk((s) => s.phase);
  useEffect(() => {
    if (phase !== 'focused' && mode === 'run') setMode('ready');
  }, [phase, mode]);

  return (
    <div className="playground">
      <div
        ref={wrapRef}
        className="game"
        tabIndex={0}
        role="application"
        aria-label="Ship It game. Press Space or tap to jump."
        data-autofocus=""
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            jump();
          }
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          wrapRef.current?.focus();
          jump();
        }}
      >
        <canvas ref={canvasRef} style={{ width: '100%', aspectRatio: `${W} / ${H}` }} />
      </div>
      <p className="muted">An original game for this desk: a build, some bugs, one button. Your best score stays in this browser.</p>
    </div>
  );
}
