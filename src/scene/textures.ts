import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { palette } from '../config/desk';

/** Deterministic PRNG so the wood grain is identical on every visit. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

/** Very dark walnut: long wavy grain along the desk's width. */
export function makeWoodTexture(size = 2048) {
  const [c, g] = canvas(size, size / 2);
  const rnd = mulberry32(7);
  g.fillStyle = palette.wood;
  g.fillRect(0, 0, c.width, c.height);
  // broad tonal bands
  for (let i = 0; i < 40; i++) {
    const y = rnd() * c.height;
    const h = 8 + rnd() * 60;
    g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(90,62,42,0.10)';
    g.fillRect(0, y, c.width, h);
  }
  // fine grain lines
  for (let i = 0; i < 1400; i++) {
    const y0 = rnd() * c.height;
    const amp = 2 + rnd() * 10;
    const freq = 0.002 + rnd() * 0.004;
    const ph = rnd() * 10;
    g.strokeStyle = rnd() > 0.35 ? `rgba(18,13,10,${0.15 + rnd() * 0.35})` : `rgba(120,86,60,${0.04 + rnd() * 0.08})`;
    g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath();
    for (let x = 0; x <= c.width; x += 16) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph) * amp * 0.25;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Soft white wall wash: bright at the bottom edge, fading up and to the sides. */
export function makeGlowTexture() {
  const [c, g] = canvas(512, 256);
  const v = g.createLinearGradient(0, c.height, 0, 0);
  v.addColorStop(0, 'rgba(255,255,255,1)');
  v.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, c.width, c.height);
  // fade sides
  g.globalCompositeOperation = 'destination-in';
  const hgr = g.createLinearGradient(0, 0, c.width, 0);
  hgr.addColorStop(0, 'rgba(0,0,0,0)');
  hgr.addColorStop(0.18, 'rgba(0,0,0,1)');
  hgr.addColorStop(0.82, 'rgba(0,0,0,1)');
  hgr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hgr;
  g.fillRect(0, 0, c.width, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Diagonal glare streak used over screen glass. */
export function makeGlareTexture() {
  const [c, g] = canvas(256, 256);
  const gr = g.createLinearGradient(0, 0, c.width, c.height);
  gr.addColorStop(0, 'rgba(255,255,255,0.0)');
  gr.addColorStop(0.32, 'rgba(255,255,255,0.0)');
  gr.addColorStop(0.42, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  gr.addColorStop(0.62, 'rgba(255,255,255,0.0)');
  gr.addColorStop(1, 'rgba(255,255,255,0.18)');
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  return new CanvasTexture(c);
}

/** The HP Victus' own keyboard: black keys, white backlit legends. */
export function makeLaptopKeyboardTexture() {
  const [c, g] = canvas(1024, 512);
  g.fillStyle = '#060606';
  g.fillRect(0, 0, c.width, c.height);
  const rows = [
    ['esc', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'del'],
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
    ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'enter'],
    ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'],
    ['ctrl', 'fn', '⊞', 'alt', '', 'alt', 'ctrl', '◂', '▾', '▸'],
  ];
  const widths: Record<string, number> = { tab: 1.5, '\\': 1.5, caps: 1.8, enter: 2.2, shift: 2.5, '': 5.2, '⌫': 1.6 };
  const pad = 24;
  const rowH = (c.height - pad * 2) / rows.length;
  rows.forEach((row, r) => {
    const units = row.reduce((s, k, i) => s + (r === 4 && i === row.length - 1 ? 2.5 : widths[k] ?? 1), 0);
    const u = (c.width - pad * 2) / units;
    let x = pad;
    row.forEach((k) => {
      const w = (widths[k] ?? 1) * u;
      const y = pad + r * rowH;
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.fillRect(x + 2, y + 2, w - 4, rowH - 4);
      g.fillStyle = '#0d0d0d';
      g.fillRect(x + 4, y + 4, w - 8, rowH - 8);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.font = `${k.length > 1 ? 15 : 22}px Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(k, x + w / 2, y + rowH / 2);
      x += w;
    });
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
