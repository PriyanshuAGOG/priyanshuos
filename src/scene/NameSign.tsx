import { useEffect, useMemo, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, Color, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { desk, monitorTop } from '../config/desk';
import { profile } from '../content/profile';
import { rgbSample, useRgb } from '../rgb/rgb';
import { useDesk } from '../state/store';
import { glowTexture } from './textures';

const TEXT = profile.shortName; // "Priyanshu"
/** Monoline script (Sacramento, SIL Open Font Licence): reads like one bent glass tube. */
const FONT_PX = 300;
const FONT = `400 ${FONT_PX}px "Sacramento"`;
const SIGN_H = 0.14; // metres, full texture height (ascender to descender plus glow)
const STRIPS = 14; // vertical slices, so wave effects travel along the name

interface Neon {
  glow: CanvasTexture;
  tube: CanvasTexture;
  core: CanvasTexture;
  w: number; // metres
}

/** Draw the word three times: a wide soft glow, the coloured tube and its white-hot core. */
function makeNeon(): Neon {
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = FONT;
  const pad = 70;
  const W = Math.ceil(probe.measureText(TEXT).width + pad * 2);
  const H = Math.round(FONT_PX * 1.3);
  const layer = (draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.font = FONT;
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = '#fff';
    g.fillStyle = '#fff';
    g.shadowColor = '#fff';
    draw(g);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  };
  const by = H * 0.7;
  const glow = layer((g) => {
    for (const [blur, lw, a] of [
      [60, 16, 0.5],
      [26, 12, 0.7],
    ] as const) {
      g.globalAlpha = a;
      g.shadowBlur = blur;
      g.lineWidth = lw;
      g.strokeText(TEXT, pad, by);
    }
  });
  const tube = layer((g) => {
    g.shadowBlur = 6;
    g.lineWidth = 9;
    g.strokeText(TEXT, pad, by);
    g.fillText(TEXT, pad, by);
  });
  const core = layer((g) => {
    g.shadowBlur = 2;
    g.lineWidth = 2.2;
    g.strokeText(TEXT, pad, by);
    g.fillText(TEXT, pad, by);
  });
  return { glow, tube, core, w: (W / H) * SIGN_H };
}

/** A plane showing one vertical slice [u0, u1] of the word. */
function stripGeometry(w: number, i: number) {
  const u0 = i / STRIPS;
  const u1 = (i + 1) / STRIPS;
  const geo = new PlaneGeometry(w / STRIPS, SIGN_H);
  const uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) < 0.5 ? u0 : u1);
  uv.needsUpdate = true;
  return geo;
}

const additive = (map: CanvasTexture, opacity = 1) => new MeshBasicMaterial({ map, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false });

/**
 * Priyanshu's name as a neon sign on the wall above the setup: a monoline
 * script bent from one tube, on clear acrylic. It glows warm amber by default,
 * can follow the desk's RGB effect (a wave runs along the letters), or take any
 * colour, from the Lighting panel, the phone or Settings. Click it to cycle:
 * own colour → desk effect → off.
 */
export function NameSign() {
  const [neon, setNeon] = useState<Neon | null>(null);
  useEffect(() => {
    let live = true;
    document.fonts
      .load(FONT, TEXT)
      .catch(() => null)
      .then(() => live && setNeon(makeNeon()));
    return () => {
      live = false;
    };
  }, []);

  const strips = useMemo(() => {
    if (!neon) return [];
    return Array.from({ length: STRIPS }, (_, i) => ({
      geo: stripGeometry(neon.w, i),
      x: -neon.w / 2 + ((i + 0.5) / STRIPS) * neon.w,
      glow: additive(neon.glow, 0.9),
      tube: additive(neon.tube),
      core: additive(neon.core),
    }));
  }, [neon]);
  const washMat = useMemo(() => additive(glowTexture() as CanvasTexture, 0.5), []);
  const c = useMemo(() => new Color(), []);
  const white = useMemo(() => new Color(1, 1, 1), []);

  const y = monitorTop + 0.092;
  const z = desk.wallZ + 0.03;
  const width = neon?.w ?? 0.5;

  useFrame(() => {
    for (const s of strips) {
      rgbSample('sign', s.x, c);
      s.glow.color.copy(c).multiplyScalar(1.1);
      s.tube.color.copy(c).multiplyScalar(1.25);
      // The core runs white-hot, but only as bright as the tube is lit.
      const lit = Math.max(c.r, c.g, c.b);
      s.core.color.copy(c).lerp(white, 0.75).multiplyScalar(lit * 0.95);
    }
    rgbSample('sign', 0, c);
    washMat.color.copy(c).multiplyScalar(0.55);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useDesk.getState().toast(useRgb.getState().cycleSign());
  };

  return (
    <group position={[0, y, z]}>
      {/* light washing the wall behind the tube */}
      <mesh position-z={-0.022} material={washMat} raycast={() => null}>
        <planeGeometry args={[width * 1.5, SIGN_H * 2.4]} />
      </mesh>
      {/* clear acrylic backing, almost invisible, on four stand-offs; it is also the click target */}
      <mesh
        position-z={-0.008}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <planeGeometry args={[width * 0.9, SIGN_H * 0.82]} />
        <meshStandardMaterial color="#9aa4b0" transparent opacity={0.06} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * width * 0.42, sy * SIGN_H * 0.36, -0.015]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.003, 0.003, 0.014, 12]} />
            <meshStandardMaterial color="#8a8a8a" metalness={0.9} roughness={0.25} />
          </mesh>
        )),
      )}
      {strips.map((s, i) => (
        <group key={i} position-x={s.x}>
          <mesh geometry={s.geo} material={s.glow} position-z={-0.002} raycast={() => null} />
          <mesh geometry={s.geo} material={s.tube} raycast={() => null} />
          <mesh geometry={s.geo} material={s.core} position-z={0.0005} raycast={() => null} />
        </group>
      ))}
    </group>
  );
}
