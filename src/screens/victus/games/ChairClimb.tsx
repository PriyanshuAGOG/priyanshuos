import { useEffect, useRef, useState } from 'react';
import { useCanvas } from './useCanvas';

/**
 * CHAIR CLIMB — an original physics climber. You sit in an office chair and
 * can only move by planting a long umbrella against the world and pushing.
 * Move the mouse (or drag a finger): the umbrella follows; where its tip hits
 * something, you move instead.
 */
type V2 = { x: number; y: number };
interface Solid {
  pts: V2[];
  label?: string;
}

const WORLD_W = 640;
const GOAL_Y = -1900;
const R = 22; // body radius
const POLE_MAX = 165;
const POLE_MIN = 36;
const G = 1500;

const rect = (x0: number, y0: number, x1: number, y1: number, label?: string): Solid => ({
  pts: [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ],
  label,
});

const LEVEL: Solid[] = [
  rect(-400, 0, 1040, 400),
  rect(-400, -3000, 0, 0),
  rect(640, -3000, 1040, 0),
  rect(250, -78, 340, 0, 'box'),
  rect(0, -140, 190, -112, 'shelf'),
  rect(430, -255, 640, -228, 'filing cabinet'),
  rect(140, -385, 300, -358, 'bookcase'),
  { pts: [{ x: 0, y: -520 }, { x: 150, y: -480 }, { x: 150, y: -456 }, { x: 0, y: -456 }], label: 'ramp' },
  rect(330, -640, 510, -614, 'monitor'),
  rect(560, -770, 640, -730, 'speaker'),
  rect(210, -895, 390, -868, 'desk'),
  { pts: [{ x: 0, y: -1035 }, { x: 125, y: -1000 }, { x: 0, y: -1000 }], label: 'wedge' },
  rect(300, -1165, 460, -1138, 'printer'),
  rect(505, -1295, 640, -1268, 'locker'),
  rect(230, -1430, 370, -1403, 'coffee machine'),
  rect(40, -1570, 190, -1543, 'water cooler'),
  rect(320, -1712, 520, -1685, 'server rack'),
  rect(0, GOAL_Y, 640, GOAL_Y + 26, 'the roof'),
];

function inside(p: V2, s: Solid) {
  // convex polygon, any winding
  let sign = 0;
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    const c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (c === 0) continue;
    const sg = Math.sign(c);
    if (sign === 0) sign = sg;
    else if (sg !== sign) return false;
  }
  return true;
}
function closestOnEdges(p: V2, s: Solid): V2 {
  let best = { x: 0, y: 0 };
  let bd = Infinity;
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby)));
    const q = { x: a.x + abx * t, y: a.y + aby * t };
    const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}
const solidAt = (p: V2) => LEVEL.find((s) => inside(p, s));

/** Push a circle out of every solid. Returns the last contact normal, if any. */
function resolveCircle(p: V2, v: V2 | null): V2 | null {
  let normal: V2 | null = null;
  for (let iter = 0; iter < 3; iter++) {
    for (const s of LEVEL) {
      const q = closestOnEdges(p, s);
      const isIn = inside(p, s);
      let dx = p.x - q.x;
      let dy = p.y - q.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      if (!isIn && d >= R) continue;
      dx /= d;
      dy /= d;
      if (isIn) {
        dx = -dx;
        dy = -dy;
      }
      const push = isIn ? d + R : R - d;
      p.x += dx * push;
      p.y += dy * push;
      normal = { x: dx, y: dy };
      if (v) {
        const vn = v.x * dx + v.y * dy;
        if (vn < 0) {
          v.x -= vn * dx * 1.15;
          v.y -= vn * dy * 1.15;
          v.x *= 0.92;
          v.y *= 0.92;
        }
      }
    }
  }
  return normal;
}

export function ChairClimb() {
  const { ref, size } = useCanvas();
  const [best, setBest] = useState(() => Number(localStorage.getItem('climb.best') || 0));
  const [won, setWon] = useState(false);
  const st = useRef({
    p: { x: 120, y: -R - 1 },
    v: { x: 0, y: 0 },
    tip: { x: 200, y: -R },
    anchored: false,
    mouse: { x: 0, y: 0 },
    hasMouse: false,
    maxH: 0,
    t0: performance.now(),
    won: false,
  });

  const reset = () => {
    st.current = { ...st.current, p: { x: 120, y: -R - 1 }, v: { x: 0, y: 0 }, tip: { x: 200, y: -R }, anchored: false, maxH: 0, t0: performance.now(), won: false };
    setWon(false);
  };

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const scale = () => size.w / WORLD_W;

    const step = (dt: number) => {
      const s = st.current;
      if (s.won) return;
      const k = scale();
      // body screen position: camera keeps it at 60% height
      const bx = s.p.x * k;
      const by = size.h * 0.6;
      let ox = s.hasMouse ? (s.mouse.x - bx) / k : 80;
      let oy = s.hasMouse ? (s.mouse.y - by) / k : -40;
      const len = Math.hypot(ox, oy) || 1;
      const L = Math.max(POLE_MIN, Math.min(POLE_MAX, len));
      ox = (ox / len) * L;
      oy = (oy / len) * L;

      if (s.anchored) {
        const cand = { x: s.p.x + ox, y: s.p.y + oy };
        if (!solidAt(cand) && Math.hypot(cand.x - s.tip.x, cand.y - s.tip.y) > 6) {
          s.anchored = false;
        } else {
          const target = { x: s.tip.x - ox, y: s.tip.y - oy };
          let dx = target.x - s.p.x;
          let dy = target.y - s.p.y;
          const m = Math.hypot(dx, dy);
          const maxStep = 900 * dt;
          if (m > maxStep) {
            dx *= maxStep / m;
            dy *= maxStep / m;
          }
          const np = { x: s.p.x + dx, y: s.p.y + dy };
          resolveCircle(np, null);
          s.v = { x: (np.x - s.p.x) / dt, y: (np.y - s.p.y) / dt };
          s.p = np;
        }
      }
      if (!s.anchored) {
        s.v.y += G * dt;
        s.v.x *= 0.998;
        s.p.x += s.v.x * dt;
        s.p.y += s.v.y * dt;
        const n = resolveCircle(s.p, s.v);
        if (n && n.y < -0.6) s.v.x *= 0.94; // rolling friction on floors
        // sweep the tip from where it was toward where the mouse wants it
        const want = { x: s.p.x + ox, y: s.p.y + oy };
        let hit: V2 | null = null;
        for (let i = 1; i <= 8 && !hit; i++) {
          const q = { x: s.tip.x + ((want.x - s.tip.x) * i) / 8, y: s.tip.y + ((want.y - s.tip.y) * i) / 8 };
          const sol = solidAt(q);
          if (sol) hit = closestOnEdges(q, sol);
        }
        if (hit) {
          s.tip = hit;
          s.anchored = true;
        } else s.tip = want;
      }
      s.maxH = Math.max(s.maxH, Math.round(-s.p.y - R));
      if (s.p.y < GOAL_Y - R + 2) {
        s.won = true;
        const secs = Math.round((performance.now() - s.t0) / 1000);
        setWon(true);
        setBest((b) => {
          const nb = b === 0 ? secs : Math.min(b, secs);
          localStorage.setItem('climb.best', String(nb));
          return nb;
        });
      }
    };

    const draw = () => {
      const s = st.current;
      const k = scale();
      const camY = s.p.y - (size.h * 0.6) / k;
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      // sky
      const g = ctx.createLinearGradient(0, 0, 0, size.h);
      const hgt = Math.min(1, -s.p.y / -GOAL_Y);
      g.addColorStop(0, `hsl(230, 35%, ${6 + hgt * 10}%)`);
      g.addColorStop(1, '#050505');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 60; i++) {
        const x = (i * 263) % size.w;
        const y = ((((i * 137) % 900) - camY * k * 0.15) % size.h + size.h) % size.h;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
      ctx.save();
      ctx.scale(k, k);
      ctx.translate(0, -camY);
      // solids
      for (const sol of LEVEL) {
        ctx.beginPath();
        sol.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = '#141414';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2 / k;
        ctx.stroke();
        if (sol.label) {
          const cx = sol.pts.reduce((a, p) => a + p.x, 0) / sol.pts.length;
          const cy = Math.min(...sol.pts.map((p) => p.y));
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.font = `${11 / k}px "JetBrains Mono Variable", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(sol.label, cx, cy + 16 / k + (sol.label === 'the roof' ? 4 : 0));
        }
      }
      // goal line
      ctx.strokeStyle = '#ffb24a';
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, GOAL_Y - 2);
      ctx.lineTo(WORLD_W, GOAL_Y - 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // umbrella (the pole)
      const { p, tip } = s;
      const ang = Math.atan2(tip.y - p.y, tip.x - p.x);
      ctx.strokeStyle = '#d9d9d9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      // closed canopy near the tip
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#ff6b3d';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-70, -9);
      ctx.lineTo(-72, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // hook handle at the hand
      ctx.strokeStyle = '#ff6b3d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(p.x - Math.cos(ang) * 6, p.y - Math.sin(ang) * 6, 6, ang + Math.PI / 2, ang + Math.PI * 1.5);
      ctx.stroke();

      // the chair + the person
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#e8e8e8';
      ctx.strokeStyle = '#e8e8e8';
      ctx.lineWidth = 2;
      ctx.beginPath(); // star base + wheels
      ctx.moveTo(-15, 18);
      ctx.lineTo(15, 18);
      ctx.stroke();
      [-14, 0, 14].forEach((x) => {
        ctx.beginPath();
        ctx.arc(x, 21, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillRect(-1.5, 6, 3, 12); // gas lift
      ctx.fillRect(-14, 2, 28, 5); // seat
      ctx.fillRect(-15, -20, 4, 24); // backrest
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(-8, -14, 14, 16); // torso (hoodie)
      ctx.fillStyle = '#e8c7a5';
      ctx.beginPath();
      ctx.arc(0, -21, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillRect(-7, -28, 14, 4); // hair
      ctx.restore();
      ctx.restore();

      // HUD
      const h = Math.max(0, Math.round((-s.p.y - R) / 10));
      ctx.fillStyle = '#fff';
      ctx.font = '600 13px "JetBrains Mono Variable", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`height ${h} m   best climb ${Math.round(s.maxH / 10)} m   goal ${-GOAL_Y / 10} m`, 12, 22);
      if (!s.hasMouse) {
        ctx.textAlign = 'center';
        ctx.font = '400 30px "Instrument Serif", serif';
        ctx.fillText('Chair Climb', size.w / 2, size.h * 0.25);
        ctx.font = '500 13px "Inter Variable", sans-serif';
        ctx.fillText('Move the mouse to swing the umbrella. Plant it and push to climb.', size.w / 2, size.h * 0.25 + 26);
      }
    };

    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      acc += dt;
      while (acc > 1 / 120) {
        step(1 / 120);
        acc -= 1 / 120;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ref, size]);

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // map from (possibly 3D-projected) client rect to layout px
    st.current.mouse = { x: ((e.clientX - r.left) / r.width) * size.w, y: ((e.clientY - r.top) / r.height) * size.h };
    st.current.hasMouse = true;
  };

  return (
    <div className="game-wrap">
      <div className="game-bar">
        <strong>Chair Climb</strong>
        <span className="muted">{won ? 'You reached the roof.' : 'Reach the roof.'}</span>
        {best > 0 && <span className="muted">Fastest: {best}s</span>}
        <button className="ghost" onClick={reset}>
          Restart
        </button>
      </div>
      <div className="game-canvas">
        <canvas ref={ref} onPointerMove={onMove} onPointerDown={onMove} style={{ width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair' }} aria-label="Chair Climb game. Move the pointer to swing the umbrella." />
        {won && (
          <div className="game-over">
            <h3>You made it to the roof.</h3>
            <button className="btn" onClick={reset}>
              Climb again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
