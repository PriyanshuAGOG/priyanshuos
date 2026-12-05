import { useEffect, useRef, useState } from 'react';
import { useCanvas } from './useCanvas';

/**
 * LIGHTS OUT — an original top-down stealth escape. The office is closed and
 * the night-guard bot is doing its rounds. Collect your badge, charger and
 * laptop, then reach the exit without being seen. Hide under desks.
 */
const MAP = [
  '####################',
  '#B....#.....d....#.#',
  '#.dd..#..##......#.#',
  '#.....#..##..dd....#',
  '#..#.......#.......#',
  '#..#..dd...#..##...#',
  '#..#.......#..##.C.#',
  '#......##..........#',
  '#.dd...##....#######',
  '#............#.....#',
  '###.###..dd..#..L..#',
  '#..........d.......#',
  '#S...#.............E',
  '####################',
];
const COLS = MAP[0].length;
const ROWS = MAP.length;
type Cell = { x: number; y: number };
const walls = new Set<string>();
const desks = new Set<string>();
let start: Cell = { x: 1, y: 12 };
let exit: Cell = { x: 19, y: 12 };
const itemsInit: Record<string, Cell> = {};
MAP.forEach((row, y) =>
  [...row].forEach((c, x) => {
    if (c === '#') walls.add(`${x},${y}`);
    if (c === 'd') desks.add(`${x},${y}`);
    if (c === 'S') start = { x, y };
    if (c === 'E') exit = { x, y };
    if (c === 'B') itemsInit.badge = { x, y };
    if (c === 'C') itemsInit.charger = { x, y };
    if (c === 'L') itemsInit.laptop = { x, y };
  }),
);
const PATROL: Cell[] = [
  { x: 4, y: 3 },
  { x: 15, y: 1 },
  { x: 17, y: 7 },
  { x: 10, y: 9 },
  { x: 16, y: 11 },
  { x: 8, y: 11 },
  { x: 4, y: 7 },
];
const solid = (x: number, y: number) => x < 0 || y < 0 || x >= COLS || y >= ROWS || walls.has(`${Math.floor(x)},${Math.floor(y)}`);

function bfs(from: Cell, to: Cell): Cell | null {
  const key = (c: Cell) => `${c.x},${c.y}`;
  const prev = new Map<string, string | null>([[key(from), null]]);
  const q: Cell[] = [from];
  while (q.length) {
    const c = q.shift()!;
    if (c.x === to.x && c.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (solid(n.x, n.y) || prev.has(key(n))) continue;
      prev.set(key(n), key(c));
      q.push(n);
    }
  }
  let cur = key(to);
  if (!prev.has(cur)) return null;
  let step = cur;
  while (prev.get(cur) && prev.get(cur) !== key(from)) {
    cur = prev.get(cur)!;
    step = cur;
  }
  if (prev.get(cur) === key(from)) step = cur;
  const [x, y] = step.split(',').map(Number);
  return { x, y };
}

function lineOfSight(a: { x: number; y: number }, b: { x: number; y: number }) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.ceil(d * 4);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
  }
  return true;
}

type Phase = 'intro' | 'play' | 'caught' | 'escaped';

export function LightsOut() {
  const { ref, size } = useCanvas();
  const [phase, setPhase] = useState<Phase>('intro');
  const [got, setGot] = useState<string[]>([]);
  const keys = useRef(new Set<string>());
  const st = useRef(newState());
  function newState() {
    return {
      p: { x: start.x + 0.5, y: start.y + 0.5 },
      g: { x: PATROL[0].x + 0.5, y: PATROL[0].y + 0.5, dir: 0, wp: 1, alert: 0, lastSeen: null as Cell | null },
      items: { ...itemsInit } as Record<string, Cell>,
      t: 0,
    };
  }
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const begin = () => {
    st.current = newState();
    setGot([]);
    setPhase('play');
    ref.current?.focus();
  };

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();

    const step = (dt: number) => {
      const s = st.current;
      if (phaseRef.current !== 'play') return;
      s.t += dt;
      const k = keys.current;
      let mx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0);
      let my = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
      const m = Math.hypot(mx, my);
      const hidden = desks.has(`${Math.floor(s.p.x)},${Math.floor(s.p.y)}`);
      const speed = hidden ? 1.6 : 3.2;
      if (m) {
        mx = (mx / m) * speed * dt;
        my = (my / m) * speed * dt;
        const r = 0.28;
        const nx = s.p.x + mx;
        if (!solid(nx + Math.sign(mx) * r, s.p.y - r) && !solid(nx + Math.sign(mx) * r, s.p.y + r)) s.p.x = nx;
        const ny = s.p.y + my;
        if (!solid(s.p.x - r, ny + Math.sign(my) * r) && !solid(s.p.x + r, ny + Math.sign(my) * r)) s.p.y = ny;
      }
      // pickups
      for (const [name, c] of Object.entries(s.items)) {
        if (Math.floor(s.p.x) === c.x && Math.floor(s.p.y) === c.y) {
          delete s.items[name];
          setGot((gg) => [...gg, name]);
        }
      }
      if (Object.keys(s.items).length === 0 && Math.floor(s.p.x) === exit.x && Math.floor(s.p.y) === exit.y) {
        setPhase('escaped');
        return;
      }
      // guard
      const g = s.g;
      const toP = { x: s.p.x - g.x, y: s.p.y - g.y };
      const dist = Math.hypot(toP.x, toP.y);
      const ang = Math.atan2(toP.y, toP.x);
      let da = Math.abs(((ang - g.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const sees = !hidden && dist < 5.5 && da < 0.55 && lineOfSight(g, s.p);
      if (sees) {
        g.alert = Math.min(1, g.alert + dt * 1.4);
        g.lastSeen = { x: Math.floor(s.p.x), y: Math.floor(s.p.y) };
      } else g.alert = Math.max(0, g.alert - dt * 0.25);
      if (dist < 0.6 && !hidden) {
        setPhase('caught');
        return;
      }
      let target: Cell;
      if (g.alert > 0.35 && g.lastSeen) target = g.lastSeen;
      else {
        target = PATROL[g.wp];
        if (Math.floor(g.x) === target.x && Math.floor(g.y) === target.y) {
          g.wp = (g.wp + 1) % PATROL.length;
          target = PATROL[g.wp];
        }
        if (g.lastSeen && g.alert <= 0.35) g.lastSeen = null;
      }
      const here = { x: Math.floor(g.x), y: Math.floor(g.y) };
      const nxt = here.x === target.x && here.y === target.y ? target : bfs(here, target);
      if (nxt) {
        const tx = nxt.x + 0.5 - g.x;
        const ty = nxt.y + 0.5 - g.y;
        const d = Math.hypot(tx, ty);
        const sp = (g.alert > 0.35 ? 3.0 : 1.7) * dt;
        if (d > 0.01) {
          g.x += (tx / d) * Math.min(sp, d);
          g.y += (ty / d) * Math.min(sp, d);
          const want = Math.atan2(ty, tx);
          da = ((want - g.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          g.dir += Math.sign(da) * Math.min(Math.abs(da), dt * 5);
        }
      }
    };

    const draw = () => {
      const s = st.current;
      const cell = Math.min(size.w / COLS, size.h / ROWS);
      const ox = (size.w - cell * COLS) / 2;
      const oy = (size.h - cell * ROWS) / 2;
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.translate(ox, oy);
      // floor
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          const k = `${x},${y}`;
          if (walls.has(k)) {
            ctx.fillStyle = '#d8d8d8';
            ctx.fillRect(x * cell, y * cell, cell, cell);
          } else {
            ctx.fillStyle = (x + y) % 2 ? '#0d0d0d' : '#101010';
            ctx.fillRect(x * cell, y * cell, cell, cell);
            if (desks.has(k)) {
              ctx.fillStyle = '#3a2c1e';
              ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
              ctx.strokeStyle = '#6b5236';
              ctx.strokeRect(x * cell + 2.5, y * cell + 2.5, cell - 5, cell - 5);
            }
          }
        }
      // exit
      const open = Object.keys(s.items).length === 0;
      ctx.fillStyle = open ? '#4dff88' : '#7a2020';
      ctx.fillRect(exit.x * cell + cell * 0.2, exit.y * cell + 2, cell * 0.6, cell - 4);
      ctx.fillStyle = '#fff';
      ctx.font = `600 ${cell * 0.3}px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', exit.x * cell + cell / 2, exit.y * cell - 3);
      // items
      const icons: Record<string, string> = { badge: '🪪', charger: '🔌', laptop: '💻' };
      ctx.font = `${cell * 0.62}px sans-serif`;
      ctx.textBaseline = 'middle';
      for (const [n, c] of Object.entries(s.items)) {
        ctx.globalAlpha = 0.75 + Math.sin(s.t * 4) * 0.25;
        ctx.fillText(icons[n], c.x * cell + cell / 2, c.y * cell + cell / 2 + 1);
      }
      ctx.globalAlpha = 1;
      // guard vision cone (clipped by walls via ray march)
      const g = s.g;
      ctx.beginPath();
      ctx.moveTo(g.x * cell, g.y * cell);
      for (let i = 0; i <= 24; i++) {
        const a = g.dir - 0.55 + (1.1 * i) / 24;
        let r = 0;
        while (r < 5.5 && !solid(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r)) r += 0.1;
        ctx.lineTo((g.x + Math.cos(a) * r) * cell, (g.y + Math.sin(a) * r) * cell);
      }
      ctx.closePath();
      ctx.fillStyle = g.alert > 0.35 ? 'rgba(255,70,60,0.28)' : 'rgba(255,230,150,0.16)';
      ctx.fill();
      // guard bot
      ctx.fillStyle = g.alert > 0.35 ? '#ff5a4a' : '#e6e6e6';
      ctx.beginPath();
      ctx.arc(g.x * cell, g.y * cell, cell * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(g.x * cell + Math.cos(g.dir) * cell * 0.18, g.y * cell + Math.sin(g.dir) * cell * 0.18, cell * 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (g.alert > 0.05) {
        ctx.fillStyle = '#ff5a4a';
        ctx.fillRect(g.x * cell - cell * 0.4, g.y * cell - cell * 0.62, cell * 0.8 * g.alert, 3);
      }
      // player
      const hidden = desks.has(`${Math.floor(s.p.x)},${Math.floor(s.p.y)}`);
      ctx.globalAlpha = hidden ? 0.45 : 1;
      ctx.fillStyle = '#7fd4ff';
      ctx.beginPath();
      ctx.arc(s.p.x * cell, s.p.y * cell, cell * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // darkness around the player (it's lights out, after all)
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      const px = ox + s.p.x * cell;
      const py = oy + s.p.y * cell;
      const rg = ctx.createRadialGradient(px, py, cell * 1.5, px, py, cell * 7);
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(1, 'rgba(0,0,0,0.82)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.textBaseline = 'alphabetic';
    };

    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ref, size]);

  const map: Record<string, string> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const onKey = (down: boolean) => (e: React.KeyboardEvent) => {
    const k = map[e.code];
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    if (down) keys.current.add(k);
    else keys.current.delete(k);
  };
  const pad = (k: string) => ({
    onPointerDown: (e: React.PointerEvent) => (e.preventDefault(), keys.current.add(k)),
    onPointerUp: () => keys.current.delete(k),
    onPointerLeave: () => keys.current.delete(k),
    onPointerCancel: () => keys.current.delete(k),
  });

  return (
    <div className="game-wrap">
      <div className="game-bar">
        <strong>Lights Out</strong>
        <span className="muted">
          {['badge', 'charger', 'laptop'].map((n) => (
            <span key={n} className={got.includes(n) ? 'got' : ''} style={{ marginRight: 8, opacity: got.includes(n) ? 1 : 0.4 }}>
              {n}
            </span>
          ))}
        </span>
        <button className="ghost" onClick={begin}>
          {phase === 'play' ? 'Restart' : 'Start'}
        </button>
      </div>
      <div className="game-canvas">
        <canvas
          ref={ref}
          tabIndex={0}
          onKeyDown={onKey(true)}
          onKeyUp={onKey(false)}
          onBlur={() => keys.current.clear()}
          style={{ width: '100%', height: '100%', outline: 'none' }}
          aria-label="Lights Out game. Use the arrow keys or WASD to move."
        />
        {phase !== 'play' && (
          <div className="game-over">
            {phase === 'intro' && (
              <>
                <h3>The office is closed.</h3>
                <p>Grab your badge, charger and laptop, then get to the exit. The guard bot sees in a cone. Desks hide you, but you move slowly under them.</p>
                <p className="muted">Arrow keys or WASD. On touch, use the pad.</p>
              </>
            )}
            {phase === 'caught' && <h3>Caught. The bot has questions.</h3>}
            {phase === 'escaped' && <h3>You got out with everything.</h3>}
            <button className="btn" onClick={begin}>
              {phase === 'intro' ? 'Start' : 'Try again'}
            </button>
          </div>
        )}
        <div className="dpad" aria-hidden>
          <button {...pad('up')}>▲</button>
          <button {...pad('left')}>◀</button>
          <button {...pad('down')}>▼</button>
          <button {...pad('right')}>▶</button>
        </div>
      </div>
    </div>
  );
}
