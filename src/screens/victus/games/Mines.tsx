import { useEffect, useMemo, useState } from 'react';

/** MINES — the classic minesweeper genre, with Domtu keeping score. First click is always safe. */
const LEVELS = {
  easy: { w: 9, h: 9, n: 10 },
  medium: { w: 16, h: 12, n: 30 },
} as const;
type Lvl = keyof typeof LEVELS;
interface C {
  mine: boolean;
  open: boolean;
  flag: boolean;
  n: number;
}

function blank(w: number, h: number): C[] {
  return Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, n: 0 }));
}
function around(i: number, w: number, h: number) {
  const x = i % w;
  const y = Math.floor(i / w);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx);
    }
  return out;
}

export function Mines() {
  const [lvl, setLvl] = useState<Lvl>('easy');
  const { w, h, n } = LEVELS[lvl];
  const [cells, setCells] = useState<C[]>(() => blank(w, h));
  const [state, setState] = useState<'ready' | 'play' | 'lost' | 'won'>('ready');
  const [flagMode, setFlagMode] = useState(false);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);

  const reset = (l: Lvl = lvl) => {
    setLvl(l);
    setCells(blank(LEVELS[l].w, LEVELS[l].h));
    setState('ready');
    setNow(0);
  };

  useEffect(() => {
    if (state !== 'play') return;
    const id = setInterval(() => setNow(Math.floor((Date.now() - t0) / 1000)), 250);
    return () => clearInterval(id);
  }, [state, t0]);

  const flags = useMemo(() => cells.filter((c) => c.flag).length, [cells]);

  const reveal = (i: number) => {
    if (state === 'lost' || state === 'won') return;
    let cs = cells.map((c) => ({ ...c }));
    if (state === 'ready') {
      const safe = new Set([i, ...around(i, w, h)]);
      const pool = cs.map((_, j) => j).filter((j) => !safe.has(j));
      for (let k = 0; k < n; k++) {
        const j = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        cs[j].mine = true;
      }
      cs.forEach((c, j) => (c.n = around(j, w, h).filter((a) => cs[a].mine).length));
      setState('play');
      setT0(Date.now());
    }
    const c = cs[i];
    if (c.flag) return;
    if (c.open && c.n > 0) {
      // chord: open neighbours if flags match
      const nb = around(i, w, h);
      if (nb.filter((a) => cs[a].flag).length !== c.n) return;
      nb.forEach((a) => !cs[a].flag && flood(cs, a));
    } else flood(cs, i);
    if (cs.some((x) => x.open && x.mine)) {
      cs = cs.map((x) => (x.mine ? { ...x, open: true } : x));
      setState('lost');
    } else if (cs.every((x) => x.mine || x.open)) {
      cs = cs.map((x) => (x.mine ? { ...x, flag: true } : x));
      setState('won');
    }
    setCells(cs);
  };
  const flood = (cs: C[], i: number) => {
    const stack = [i];
    while (stack.length) {
      const j = stack.pop()!;
      const c = cs[j];
      if (c.open || c.flag) continue;
      c.open = true;
      if (c.n === 0 && !c.mine) stack.push(...around(j, w, h));
    }
  };
  const flag = (i: number) => {
    if (state !== 'play' || cells[i].open) return;
    setCells((cs) => cs.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c)));
  };

  const face = state === 'lost' ? 'x_x' : state === 'won' ? '^_^' : '•‿•';

  return (
    <div className="game-wrap mines">
      <div className="game-bar">
        <strong>Mines</strong>
        <select value={lvl} onChange={(e) => reset(e.target.value as Lvl)} aria-label="Difficulty">
          <option value="easy">Easy 9×9</option>
          <option value="medium">Medium 16×12</option>
        </select>
        <span className="mono">⚑ {n - flags}</span>
        <button className="mines-face" onClick={() => reset()} aria-label="New game" title="New game">
          {face}
        </button>
        <span className="mono">⏱ {now}s</span>
        <button className={`ghost${flagMode ? ' on' : ''}`} aria-pressed={flagMode} onClick={() => setFlagMode((f) => !f)}>
          Flag mode
        </button>
      </div>
      <div className="mines-board-wrap">
        <div className="mines-board" style={{ gridTemplateColumns: `repeat(${w}, 1fr)`, aspectRatio: `${w} / ${h}`, ['--ar' as string]: w / h }} role="grid" aria-label="Minefield">
          {cells.map((c, i) => (
            <button
              key={i}
              className={`mc${c.open ? ' open' : ''}${c.open && c.mine ? ' boom' : ''} n${c.n}`}
              onClick={() => (flagMode ? flag(i) : reveal(i))}
              onContextMenu={(e) => (e.preventDefault(), flag(i))}
              aria-label={c.open ? (c.mine ? 'mine' : c.n ? String(c.n) : 'empty') : c.flag ? 'flagged' : 'hidden'}
            >
              {c.open ? (c.mine ? '●' : c.n || '') : c.flag ? '⚑' : ''}
            </button>
          ))}
        </div>
      </div>
      <p className="game-foot muted">{state === 'won' ? `Cleared in ${now}s. Domtu approves.` : state === 'lost' ? 'Boom. Click the face to try again.' : 'Click to reveal, right-click (or Flag mode) to flag. Click a number to clear around it.'}</p>
    </div>
  );
}
