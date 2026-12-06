import { useEffect, useRef, useState } from 'react';
import { RGB_SWATCHES } from '../../../../rgb/rgb';

const COLOURS = ['#111111', ...RGB_SWATCHES];
const SIZES = [3, 8, 18, 36];

/** A small paint app. The drawing stays in this tab; Save downloads a PNG. */
export function Paint() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [colour, setColour] = useState('#ff3dc8');
  const [size, setSize] = useState(8);
  const [tool, setTool] = useState<'brush' | 'erase'>('brush');
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = ref.current!;
    c.width = 1600;
    c.height = 1000;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
  }, []);

  const at = (e: React.PointerEvent) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const g = ref.current!.getContext('2d')!;
    g.strokeStyle = tool === 'erase' ? '#fff' : colour;
    g.lineWidth = size * (tool === 'erase' ? 2 : 1);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  };

  return (
    <div className="paint">
      <div className="paint-bar">
        <button aria-pressed={tool === 'brush'} onClick={() => setTool('brush')}>
          Brush
        </button>
        <button aria-pressed={tool === 'erase'} onClick={() => setTool('erase')}>
          Eraser
        </button>
        <span className="paint-sep" />
        {SIZES.map((s) => (
          <button key={s} aria-pressed={size === s} aria-label={`Size ${s}`} onClick={() => setSize(s)}>
            <i style={{ width: Math.max(3, s / 2.4), height: Math.max(3, s / 2.4) }} />
          </button>
        ))}
        <span className="paint-sep" />
        {COLOURS.map((c) => (
          <button key={c} className="paint-sw" style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={colour === c} onClick={() => (setColour(c), setTool('brush'))} />
        ))}
        <span className="paint-grow" />
        <button
          onClick={() => {
            const c = ref.current!;
            const g = c.getContext('2d')!;
            g.fillStyle = '#fff';
            g.fillRect(0, 0, c.width, c.height);
          }}
        >
          Clear
        </button>
        <button
          onClick={() => {
            const a = document.createElement('a');
            a.href = ref.current!.toDataURL('image/png');
            a.download = 'desk-paint.png';
            a.click();
          }}
        >
          Save
        </button>
      </div>
      <div className="paint-stage">
        <canvas
          ref={ref}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = at(e);
            line(last.current, last.current);
          }}
          onPointerMove={(e) => {
            if (!last.current) return;
            const p = at(e);
            line(last.current, p);
            last.current = p;
          }}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
    </div>
  );
}
