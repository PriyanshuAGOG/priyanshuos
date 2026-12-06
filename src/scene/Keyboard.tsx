import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  InstancedBufferAttribute,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoundedBox } from '@react-three/drei';
import { keyboard, palette } from '../config/desk';
import { rgbSample, useRgb, RGB_MODES } from '../rgb/rgb';
import { keyActivity, useDesk } from '../state/store';
import { keys, LAYOUT_H, LAYOUT_W } from './keyLayout';
import { damp } from './rig';
import { glowTexture } from './textures';

const COLS = 16;
const ROWS = 8;
const CELL = 128;

/** OEM-style sculpt: per-row keycap height (m) and tilt toward the typist (rad). */
const ROW_H = [0.0098, 0.0098, 0.0093, 0.0088, 0.009, 0.0094];
const ROW_TILT = [0.12, 0.14, 0.07, 0, -0.06, -0.1];
const BASE_H = 0.009;

function makeLegendAtlas() {
  const c = document.createElement('canvas');
  c.width = COLS * CELL;
  c.height = ROWS * CELL;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  keys.forEach((k, i) => {
    const x = (i % COLS) * CELL + CELL / 2;
    const y = Math.floor(i / COLS) * CELL + CELL / 2;
    g.font = `bold ${k.label.length > 1 ? 34 : 58}px Arial, sans-serif`;
    g.fillText(k.label, x, y);
  });
  const t = new CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** A keycap that is narrower at the top than at the base, like a real sculpted cap. */
function makeCap(w: number, d: number): BufferGeometry {
  const g = new RoundedBoxGeometry(w, BASE_H, d, 3, 0.0011);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = Math.max(0, Math.min(1, (y + BASE_H / 2) / BASE_H)); // 0 bottom → 1 top
    const x = p.getX(i);
    const z = p.getZ(i);
    const ix = 1 - (0.0016 * t) / (w / 2);
    const iz = 1 - (0.0022 * t) / (d / 2);
    p.setX(i, x * ix);
    // the top sits a little toward the back, like spherical/cylindrical caps
    p.setZ(i, z * iz - 0.0004 * t);
  }
  g.computeVertexNormals();
  return g;
}

export function Keyboard() {
  const { unit: u, gap, plateH, tilt, backExtra } = keyboard;
  const width = LAYOUT_W * u;
  const depth = LAYOUT_H * u;
  const caseW = width + 0.02;
  const caseD = depth + 0.018 + backExtra;
  const caseZ = -backExtra / 2;

  // One instanced mesh per keycap width (the taper is absolute, so widths can't share a geometry).
  const groups = useMemo(() => {
    const byW = new Map<number, number[]>();
    keys.forEach((k, i) => byW.set(k.w, [...(byW.get(k.w) ?? []), i]));
    return [...byW.entries()].map(([w, idx]) => ({ w, idx, geo: makeCap(w * u - gap * 2, u - gap * 2) }));
  }, [u, gap]);
  const slotOf = useMemo(() => {
    const m: { g: number; j: number }[] = [];
    groups.forEach((gr, g) => gr.idx.forEach((i, j) => (m[i] = { g, j })));
    return m;
  }, [groups]);

  const capRefs = useRef<(InstancedMesh | null)[]>([]);
  const legendsRef = useRef<InstancedMesh>(null);
  const padsRef = useRef<InstancedMesh>(null);
  const press = useMemo(() => new Float32Array(keys.length), []);

  const legendGeo = useMemo(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const padGeo = useMemo(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const legendMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { map: { value: makeLegendAtlas() } },
        vertexShader: /* glsl */ `
          attribute vec4 aUv; attribute vec3 aColor;
          varying vec2 vUv; varying vec3 vColor;
          void main(){
            vUv = aUv.xy + uv * aUv.zw; vColor = aColor;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D map; varying vec2 vUv; varying vec3 vColor;
          void main(){
            float a = texture2D(map, vUv).a;
            // shine-through legend: the switch LED colour, never fully dark (printed legend)
            vec3 c = max(vColor, vec3(0.16));
            gl_FragColor = vec4(c, min(1.0, a * 1.5));
          }`,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const padMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  // Soft per-key halos: the colour that bleeds out between the caps onto the plate.
  const haloMat = useMemo(
    () => new MeshBasicMaterial({ map: glowTexture(), color: '#fff', transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  const haloRef = useRef<InstancedMesh>(null);
  const underMats = useMemo(
    () => [0, 1, 2].map(() => new MeshBasicMaterial({ map: glowTexture(), color: '#fff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })),
    [],
  );

  const m = useMemo(() => new Matrix4(), []);
  const q = useMemo(() => new Quaternion(), []);
  const pos = useMemo(() => new Vector3(), []);
  const scl = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(), []);
  const X = useMemo(() => new Vector3(1, 0, 0), []);

  const keyXZ = (i: number) => [(keys[i].cx - LAYOUT_W / 2) * u, (keys[i].cy - LAYOUT_H / 2 + 0.5) * u] as const;

  const writeKey = (i: number, p: number) => {
    const k = keys[i];
    const [x, z] = keyXZ(i);
    const h = ROW_H[k.row];
    q.setFromAxisAngle(X, ROW_TILT[k.row]);
    pos.set(x, plateH + 0.0015 + h / 2 - p * 0.0034, z);
    scl.set(1, h / BASE_H, 1);
    m.compose(pos, q, scl);
    const { g, j } = slotOf[i];
    capRefs.current[g]!.setMatrixAt(j, m);
    // legend on the top face
    up.set(0, 1, 0).applyQuaternion(q);
    pos.addScaledVector(up, h / 2 + 0.00012);
    const s = Math.min(u * 0.52, (k.w * u - gap * 2) * 0.7);
    scl.set(s, 1, s);
    m.compose(pos, q, scl);
    legendsRef.current!.setMatrixAt(i, m);
  };

  useLayoutEffect(() => {
    const uv = new Float32Array(keys.length * 4);
    keys.forEach((k, i) => {
      uv.set([(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS], i * 4);
      writeKey(i, 0);
      const [x, z] = keyXZ(i);
      m.makeScale(k.w * u - gap * 0.6, 1, u - gap * 0.6).setPosition(x, plateH + 0.0003, z);
      padsRef.current!.setMatrixAt(i, m);
      padsRef.current!.setColorAt(i, new Color('#fff'));
      m.makeScale(k.w * u * 1.5 + u * 0.4, 1, u * 1.7).setPosition(x, plateH + 0.0006, z);
      haloRef.current!.setMatrixAt(i, m);
      haloRef.current!.setColorAt(i, new Color('#fff'));
    });
    legendGeo.setAttribute('aUv', new InstancedBufferAttribute(uv, 4));
    legendGeo.setAttribute('aColor', new InstancedBufferAttribute(new Float32Array(keys.length * 3).fill(1), 3));
    capRefs.current.forEach((c) => c && (c.instanceMatrix.needsUpdate = true));
    legendsRef.current!.instanceMatrix.needsUpdate = true;
    padsRef.current!.instanceMatrix.needsUpdate = true;
    haloRef.current!.instanceMatrix.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tmp = useMemo(() => new Color(), []);
  const sideMats = useMemo(() => [0, 1].map(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false })), []);
  const ledMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);

  useFrame((_, dt) => {
    const dirty = new Set<number>();
    for (let i = 0; i < keys.length; i++) {
      const target = keyActivity.pressed.get(keys[i].code) ? 1 : 0;
      const prev = press[i];
      if (prev === target) continue;
      const next = Math.abs(prev - target) < 0.004 ? target : damp(prev, target, target ? 40 : 9, dt);
      press[i] = next;
      writeKey(i, Math.min(1, next));
      dirty.add(slotOf[i].g);
      dirty.add(-1);
    }
    dirty.forEach((g) => {
      if (g === -1) legendsRef.current!.instanceMatrix.needsUpdate = true;
      else capRefs.current[g]!.instanceMatrix.needsUpdate = true;
    });

    // Per-key RGB: every key samples the effect at its own world x.
    const col = legendGeo.getAttribute('aColor') as InstancedBufferAttribute;
    const reactive = useRgb.getState().mode === 'reactive';
    for (let i = 0; i < keys.length; i++) {
      const [x] = keyXZ(i);
      rgbSample('keyboard', keyboard.x + x, tmp, reactive ? press[i] : 0);
      if (!reactive && press[i] > 0) tmp.lerp(new Color(1, 1, 1), press[i] * 0.5);
      padsRef.current!.setColorAt(i, tmp);
      haloRef.current!.setColorAt(i, tmp);
      col.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    padsRef.current!.instanceColor!.needsUpdate = true;
    haloRef.current!.instanceColor!.needsUpdate = true;
    underMats.forEach((um, k) => rgbSample('keyboard', keyboard.x + (k - 1) * caseW * 0.33, um.color).multiplyScalar(0.55));
    col.needsUpdate = true;
    rgbSample('keyboard', keyboard.x - caseW / 2, sideMats[0].color);
    rgbSample('keyboard', keyboard.x + caseW / 2, sideMats[1].color);
    // lock indicators: white when lighting is on, dim otherwise
    ledMat.color.setScalar(useRgb.getState().mode === 'off' ? 0.08 : 0.9);
  });

  const onKnob = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const next = useRgb.getState().cycleMode();
    useDesk.getState().toast(`Lighting: ${RGB_MODES.find((m) => m.id === next)?.label}`);
  };

  const cable = useMemo(() => {
    const port = new Vector3(keyboard.x - 0.11, 0.012, keyboard.z - caseD / 2 + caseZ - 0.004);
    const pts = [
      port,
      port.clone().add(new Vector3(0, -0.004, -0.025)),
      new Vector3(-0.24, 0.0045, -0.33),
      new Vector3(-0.29, 0.0045, -0.5),
      new Vector3(-0.27, 0.0045, -0.7),
      new Vector3(-0.26, 0.0045, -0.76),
    ];
    return { geo: new TubeGeometry(new CatmullRomCurve3(pts), 120, 0.0019, 8), port };
  }, [caseD, caseZ]);

  const lift = Math.sin(tilt) * (caseD / 2) + 0.003;

  return (
    <>
      <group position={[keyboard.x, lift, keyboard.z]} rotation-x={tilt}>
        {/* bottom case */}
        <RoundedBox args={[caseW, plateH, caseD]} radius={0.005} smoothness={4} position={[0, plateH / 2, caseZ]} castShadow receiveShadow>
          <meshStandardMaterial color="#070707" roughness={0.55} metalness={0.2} />
        </RoundedBox>
        {/* anodised aluminium top plate */}
        <RoundedBox args={[caseW - 0.002, 0.0016, caseD - 0.002]} radius={0.0007} smoothness={2} position={[0, plateH - 0.0006, caseZ]} receiveShadow>
          <meshStandardMaterial color="#141416" roughness={0.32} metalness={0.85} />
        </RoundedBox>
        {/* RGB light bars on both sides */}
        {[-1, 1].map((s, i) => (
          <mesh key={s} position={[s * (caseW / 2 + 0.0003), plateH * 0.45, caseZ]} material={sideMats[i]}>
            <boxGeometry args={[0.0008, 0.0026, caseD - 0.02]} />
          </mesh>
        ))}
        {/* per-key glow pads under the floating caps */}
        <instancedMesh ref={padsRef} args={[padGeo, padMat, keys.length]} frustumCulled={false} />
        <instancedMesh ref={haloRef} args={[padGeo, haloMat, keys.length]} frustumCulled={false} raycast={() => null} />
        {groups.map((gr, g) => (
          <instancedMesh
            key={gr.w}
            ref={(el) => {
              capRefs.current[g] = el;
            }}
            args={[gr.geo, undefined, gr.idx.length]}
            castShadow
            receiveShadow
            frustumCulled={false}
          >
            <meshStandardMaterial color={palette.keycap} roughness={0.62} metalness={0.04} />
          </instancedMesh>
        ))}
        <instancedMesh ref={legendsRef} args={[legendGeo, legendMat, keys.length]} frustumCulled={false} />

        {/* rear strip: volume / lighting knob + lock indicators */}
        <group position={[0, plateH, -depth / 2 - backExtra / 2 + 0.002]}>
          <group
            position={[width / 2 - 0.016, 0.006, 0]}
            onClick={onKnob}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => (document.body.style.cursor = '')}
          >
            <mesh castShadow>
              <cylinderGeometry args={[0.0085, 0.009, 0.012, 48]} />
              <meshStandardMaterial color="#2a2a2c" roughness={0.28} metalness={0.95} flatShading />
            </mesh>
            <mesh position-y={0.0061} rotation-x={-Math.PI / 2}>
              <circleGeometry args={[0.0078, 48]} />
              <meshStandardMaterial color="#1b1b1d" roughness={0.5} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.0062, -0.0055]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[0.0009, 0.0025]} />
              <meshBasicMaterial color="#fff" toneMapped={false} />
            </mesh>
          </group>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[width / 2 - 0.05 - i * 0.008, 0.0002, 0]} rotation-x={-Math.PI / 2} material={ledMat}>
              <circleGeometry args={[0.0011, 16]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* RGB underglow spilling onto the desk mat */}
      {underMats.map((um, k) => (
        <mesh key={k} rotation-x={-Math.PI / 2} position={[keyboard.x + (k - 1) * caseW * 0.33, 0.0035, keyboard.z + caseZ]} material={um} raycast={() => null}>
          <planeGeometry args={[caseW * 0.55, caseD * 1.6]} />
        </mesh>
      ))}
      {/* braided USB-C cable */}
      <mesh geometry={cable.geo} castShadow>
        <meshStandardMaterial color="#111" roughness={0.85} />
      </mesh>
      <mesh position={cable.port.clone().add(new Vector3(0, 0, -0.008))}>
        <boxGeometry args={[0.009, 0.005, 0.016]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.5} />
      </mesh>
    </>
  );
}
