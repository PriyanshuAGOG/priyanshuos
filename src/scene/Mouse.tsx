import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Raycaster,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBox } from '@react-three/drei';
import { mouse, palette } from '../config/desk';
import { rgbSample, useRgb, RGB_SWATCHES } from '../rgb/rgb';
import { glowTexture } from './textures';

/** Gaming mouse, right-handed. Length along −z (front faces the monitors). */
const L = 0.124;
const W = 0.066;
const H = 0.04;

const lerpTable = (table: [number, number][], s: number) => {
  for (let i = 1; i < table.length; i++) {
    if (s <= table[i][0]) {
      const [s0, v0] = table[i - 1];
      const [s1, v1] = table[i];
      const k = (s - s0) / (s1 - s0);
      const e = k * k * (3 - 2 * k);
      return v0 + (v1 - v0) * e;
    }
  }
  return table[table.length - 1][1];
};
// s: 0 at the front tip, 1 at the back.
const WIDTH: [number, number][] = [
  [0, 0.78],
  [0.25, 0.84],
  [0.45, 0.85],
  [0.72, 1],
  [1, 0.84],
];
const HEIGHT: [number, number][] = [
  [0, 0.36],
  [0.3, 0.64],
  [0.62, 1],
  [0.85, 0.86],
  [1, 0.42],
];

/** Deform a sphere into an ergonomic shell (superellipsoid + profiles + thumb groove). */
function makeShell(): BufferGeometry {
  let g: BufferGeometry = new SphereGeometry(1, 128, 80);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const sp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const s = (sp(z, 0.62) + 1) / 2; // −1 front … +1 back
    const wf = lerpTable(WIDTH, s);
    const hf = lerpTable(HEIGHT, s);
    let X = sp(x, 0.58) * (W / 2) * wf;
    const Z = sp(z, 0.62) * (L / 2);
    let Y = y > 0 ? Math.pow(y, 0.75) * H * hf : y * 0.004;
    // thumb groove on the left side, mid-height
    if (X < 0 && y > 0) {
      const along = Math.exp(-Math.pow((s - 0.46) / 0.16, 2));
      const height = Math.exp(-Math.pow((y - 0.35) / 0.25, 2));
      X += along * height * 0.0045;
    }
    // slight right-hand tilt: lower the right edge
    Y -= Math.max(0, X / (W / 2)) * 0.004 * Math.max(0, y);
    p.setXYZ(i, X, Math.max(0, Y + 0.0015), Z);
  }
  g.computeVertexNormals();
  return g;
}

export function Mouse() {
  const shell = useMemo(makeShell, []);
  const shellMesh = useMemo(() => new Mesh(shell), [shell]);
  const ray = useMemo(() => new Raycaster(), []);

  /** Height of the shell at (x, z), found by casting straight down onto it. */
  const topAt = (x: number, z: number) => {
    ray.set(new Vector3(x, 1, z), new Vector3(0, -1, 0));
    const hit = ray.intersectObject(shellMesh)[0];
    return hit ? hit.point.y : 0;
  };
  /** Point on the shell surface found by casting inward from a direction at a given height. */
  const sideAt = (angle: number, y: number) => {
    const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    ray.set(dir.clone().multiplyScalar(0.2).setY(y), dir.clone().negate());
    const hit = ray.intersectObject(shellMesh)[0];
    return hit ? hit.point : new Vector3();
  };

  const parts = useMemo(() => {
    const sz = (s: number) => -L / 2 + s * L; // s → z
    // centre split between the two primary buttons
    const split = new TubeGeometry(
      new CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => {
        const z = sz(0.02 + (i / 11) * 0.4);
        return new Vector3(0, topAt(0, z) + 0.0002, z);
      })),
      40,
      0.00055,
      6,
    );
    // rear edge of the buttons
    const edge = new TubeGeometry(
      new CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => {
        const x = (-0.46 + (i / 15) * 0.92) * W;
        const z = sz(0.42) + Math.pow(x / (W * 0.46), 2) * -0.012;
        return new Vector3(x, topAt(x, z) + 0.0002, z);
      })),
      40,
      0.0005,
      6,
    );
    // RGB ring around the base
    const ring = new TubeGeometry(
      new CatmullRomCurve3(
        Array.from({ length: 96 }, (_, i) => sideAt((i / 96) * Math.PI * 2, 0.003).multiplyScalar(1.001)),
        true,
      ),
      192,
      0.0007,
      6,
      true,
    );
    const wheelZ = sz(0.2);
    const wheelY = topAt(0, wheelZ);
    const dpiZ = sz(0.33);
    const logoZ = sz(0.7);
    // side buttons (left / thumb side)
    const side = [0.34, 0.5].map((s) => {
      const ang = Math.PI; // pointing −x
      const pt = new Vector3();
      ray.set(new Vector3(-0.2, 0.021, sz(s)), new Vector3(1, 0, 0));
      const hit = ray.intersectObject(shellMesh)[0];
      if (hit) pt.copy(hit.point);
      return { pt, ang };
    });
    // RGB light strips sweeping along both sides (a gaming-mouse signature)
    const strip = (sx: number) =>
      new TubeGeometry(
        new CatmullRomCurve3(
          Array.from({ length: 24 }, (_, i) => {
            const s = 0.12 + (i / 23) * 0.8;
            const z = sz(s);
            const y = 0.006 + lerpTable(HEIGHT, s) * H * 0.32;
            ray.set(new Vector3(sx * 0.2, y, z), new Vector3(-sx, 0, 0));
            const hit = ray.intersectObject(shellMesh)[0];
            return hit ? hit.point.clone().add(new Vector3(sx * 0.0004, 0, 0)) : new Vector3(sx * W * 0.4, y, z);
          }),
        ),
        96,
        0.0009,
        8,
      );
    const strips = [strip(-1), strip(1)];
    return { split, edge, ring, strips, wheelZ, wheelY, dpiZ, dpiY: topAt(0, dpiZ), logoZ, logoY: topAt(0, logoZ), side };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shellMesh]);

  const ringMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const wheelMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const logoMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false, transparent: true }), []);
  const glowMat = useMemo(
    () => new MeshBasicMaterial({ map: glowTexture(), color: '#fff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  const shellMat = useMemo(() => new MeshStandardMaterial({ color: palette.mouse, roughness: 0.3, metalness: 0.15 }), []);
  const splitMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const stripMats = useMemo(() => [0, 1].map(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false })), []);
  const dpiMats = useMemo(() => [0, 1, 2].map(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false })), []);
  const c = useMemo(() => new Color(), []);
  const group = useRef<import('three').Group>(null);

  useFrame(() => {
    const x = mouse.x;
    rgbSample('mouse', x, c);
    ringMat.color.copy(c);
    logoMat.color.copy(c);
    rgbSample('mouse', x - 0.02, wheelMat.color);
    glowMat.color.copy(c).multiplyScalar(0.7);
    rgbSample('mouse', x - W / 2, stripMats[0].color);
    rgbSample('mouse', x + W / 2, stripMats[1].color);
    rgbSample('mouse', x + 0.01, splitMat.color);
    dpiMats.forEach((m, i) => rgbSample('mouse', x - 0.01 + i * 0.01, m.color));
  });

  const cable = useMemo(() => {
    const pts = [
      new Vector3(0, 0.008, -L / 2 + 0.002),
      new Vector3(0, 0.006, -L / 2 - 0.03),
      new Vector3(-0.02, 0.0035, -L / 2 - 0.12),
      new Vector3(0.03, 0.0035, -L / 2 - 0.26),
      new Vector3(0.02, 0.0035, -L / 2 - 0.42),
    ];
    return new TubeGeometry(new CatmullRomCurve3(pts), 80, 0.0016, 8);
  }, []);

  // Clicking the mouse cycles the lighting colour, like the DPI/lighting button on a real one.
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = useRgb.getState();
    const i = RGB_SWATCHES.indexOf(s.color.toLowerCase());
    s.set({ color: RGB_SWATCHES[(i + 1) % RGB_SWATCHES.length], mode: s.mode === 'off' ? 'static' : s.mode });
  };

  return (
    <group ref={group} position={[mouse.x, 0.003, mouse.z]} rotation-y={-0.1}>
      <mesh
        geometry={shell}
        material={shellMat}
        castShadow
        receiveShadow
        onClick={onClick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      <mesh geometry={parts.split} material={splitMat} />
      <mesh geometry={parts.edge}>
        <meshStandardMaterial color="#000" roughness={0.7} />
      </mesh>
      {parts.strips.map((g, i) => (
        <mesh key={i} geometry={g} material={stripMats[i]} />
      ))}
      {/* DPI stage LEDs */}
      {dpiMats.map((m, i) => (
        <mesh key={i} position={[0.0045, parts.dpiY + 0.0002, parts.dpiZ - 0.003 + i * 0.003]} rotation-x={-Math.PI / 2} material={m}>
          <circleGeometry args={[0.0007, 12]} />
        </mesh>
      ))}
      {/* paracord-style cable to the PC */}
      <mesh geometry={cable} castShadow>
        <meshStandardMaterial color="#121212" roughness={0.9} />
      </mesh>
      <mesh geometry={parts.ring} material={ringMat} />

      {/* scroll wheel in its slot */}
      <group position={[0, parts.wheelY - 0.0035, parts.wheelZ]}>
        <mesh position-y={0.0025}>
          <boxGeometry args={[0.0095, 0.004, 0.022]} />
          <meshStandardMaterial color="#0c0c0c" roughness={0.8} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} position-y={0.0042}>
          <cylinderGeometry args={[0.0068, 0.0068, 0.0058, 32]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} rotation-z={Math.PI / 2} position={[s * 0.0033, 0.0042, 0]} material={wheelMat}>
            <cylinderGeometry args={[0.0064, 0.0064, 0.0007, 32]} />
          </mesh>
        ))}
      </group>

      {/* DPI button */}
      <RoundedBox args={[0.0055, 0.0025, 0.009]} radius={0.001} position={[0, parts.dpiY + 0.0006, parts.dpiZ]}>
        <meshStandardMaterial color="#1a1a1a" roughness={0.5} />
      </RoundedBox>

      {/* palm logo: an original hexagon mark that carries the RGB colour */}
      <mesh position={[0, parts.logoY + 0.0004, parts.logoZ]} rotation-x={-Math.PI / 2 - 0.12} material={logoMat}>
        <ringGeometry args={[0.0042, 0.0058, 6]} />
      </mesh>

      {/* side buttons */}
      {parts.side.map(({ pt }, i) => (
        <RoundedBox key={i} args={[0.004, 0.006, 0.014]} radius={0.0018} smoothness={3} position={[pt.x - 0.0008, pt.y, pt.z]}>
          <meshStandardMaterial color="#1c1c1e" roughness={0.25} metalness={0.4} />
        </RoundedBox>
      ))}

      {/* underglow on the mat */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.0003} material={glowMat} raycast={() => null}>
        <planeGeometry args={[0.16, 0.2]} />
      </mesh>
    </group>
  );
}
