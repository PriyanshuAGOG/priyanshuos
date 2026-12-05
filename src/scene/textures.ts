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

let _glow: CanvasTexture | null = null;
/** Soft round glow (white centre → transparent), tinted by material colour. */
export function glowTexture() {
  if (_glow) return _glow;
  const [c, g] = canvas(256, 256);
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,0.9)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  _glow = new CanvasTexture(c);
  _glow.colorSpace = SRGBColorSpace;
  return _glow;
}

/** Hex-perforated metal mesh for the cooling stand (alpha = holes). */
export function makeMeshGrilleTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#000';
  const r = 7;
  const dx = r * 2.4;
  const dy = r * 2.08;
  for (let row = 0, y = 0; y < 520; row++, y += dy)
    for (let x = row % 2 ? dx / 2 : 0; x < 520; x += dx) {
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.fill();
    }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Procedural moon surface for the moon lamp. */
export function makeMoonTexture() {
  const [c, g] = canvas(1024, 512);
  const rnd = mulberry32(11);
  g.fillStyle = '#e9e4d8';
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(150,140,125,${0.05 + rnd() * 0.12})`;
    g.beginPath();
    g.ellipse(rnd() * 1024, rnd() * 512, 30 + rnd() * 140, 20 + rnd() * 90, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 1024;
    const y = rnd() * 512;
    const r = 1 + Math.pow(rnd(), 3) * 26;
    g.strokeStyle = `rgba(120,110,100,${0.15 + rnd() * 0.25})`;
    g.lineWidth = Math.max(1, r * 0.18);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Radial wall glow: bright centre fading out — used for monitor backlights. */
let _wall: CanvasTexture | null = null;
export function wallGlowTexture() {
  if (_wall) return _wall;
  const [c, g] = canvas(256, 256);
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,0.85)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.32)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  _wall = new CanvasTexture(c);
  _wall.colorSpace = SRGBColorSpace;
  return _wall;
}

/** Speaker-grille dots strip. */
export function makeDotsTexture() {
  const [c, g] = canvas(512, 32);
  g.fillStyle = '#0b0b0b';
  g.fillRect(0, 0, 512, 32);
  g.fillStyle = '#000';
  for (let y = 6; y < 32; y += 8) for (let x = 4; x < 512; x += 8) g.fillRect(x, y, 4, 4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
