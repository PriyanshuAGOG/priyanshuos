import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, InstancedBufferAttribute, Matrix4, PlaneGeometry, ShaderMaterial, type InstancedMesh } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoundedBox } from '@react-three/drei';
import { keyboard, palette } from '../config/desk';
import { keyActivity } from '../state/store';
import { keys, LAYOUT_H, LAYOUT_W } from './keyLayout';
import { damp } from './rig';

const COLS = 16;
const ROWS = 8;
const CELL = 128;

/** One texture holding every legend, white on transparent. */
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
    g.font = `bold ${k.label.length > 1 ? 36 : 60}px Arial, sans-serif`;
    g.fillText(k.label, x, y);
  });
  return new CanvasTexture(c);
}

/**
 * The gaming keyboard: black caps, white backlight bleeding through the gaps,
 * white legends. It mirrors the visitor's own keyboard — press a key and the
 * matching cap goes down and lights up.
 */
export function Keyboard() {
  const capsRef = useRef<InstancedMesh>(null);
  const legendsRef = useRef<InstancedMesh>(null);
  const glowRef = useRef<InstancedMesh>(null);
  const press = useMemo(() => new Float32Array(keys.length), []);
  const { unit: u, gap, capH, plateH } = keyboard;
  const width = LAYOUT_W * u;
  const depth = LAYOUT_H * u;

  const capGeo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.12), []);
  const legendGeo = useMemo(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const legendMat = useMemo(() => {
    const m = new ShaderMaterial({
      uniforms: { map: { value: makeLegendAtlas() } },
      vertexShader: /* glsl */ `
        attribute vec4 aUv; attribute float aGlow;
        varying vec2 vUv; varying float vGlow;
        void main(){
          vUv = aUv.xy + uv * aUv.zw; vGlow = aGlow;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; varying vec2 vUv; varying float vGlow;
        void main(){
          float a = texture2D(map, vUv).a;
          gl_FragColor = vec4(vec3(1.0), min(1.0, a * 1.4) * (0.8 + 0.2 * vGlow));
        }`,
      transparent: true,
      depthWrite: false,
    });
    return m;
  }, []);

  const posOf = (i: number) => {
    const k = keys[i];
    return [(k.cx - LAYOUT_W / 2) * u, (k.cy - LAYOUT_H / 2 + 0.5) * u] as const;
  };

  const m = useMemo(() => new Matrix4(), []);
  const writeKey = (i: number, p: number) => {
    const k = keys[i];
    const [x, z] = posOf(i);
    const y = plateH + capH / 2 - p * 0.003;
    m.makeScale(k.w * u - gap * 2, capH, u - gap * 2).setPosition(x, y, z);
    capsRef.current!.setMatrixAt(i, m);
    const s = Math.min(u * 0.62, k.w * u * 0.8);
    m.makeScale(s, 1, s).setPosition(x, y + capH / 2 + 0.0002, z);
    legendsRef.current!.setMatrixAt(i, m);
  };

  useLayoutEffect(() => {
    const uv = new Float32Array(keys.length * 4);
    keys.forEach((_, i) => {
      uv.set([(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS], i * 4);
      writeKey(i, 0);
      capsRef.current!.setColorAt(i, new Color(palette.keycap));
    });
    keys.forEach((k, i) => {
      const [x, z] = posOf(i);
      m.makeScale(k.w * u - gap * 0.5, 1, u - gap * 0.5).setPosition(x, plateH + 0.0003, z);
      glowRef.current!.setMatrixAt(i, m);
    });
    glowRef.current!.instanceMatrix.needsUpdate = true;
    legendGeo.setAttribute('aUv', new InstancedBufferAttribute(uv, 4));
    legendGeo.setAttribute('aGlow', new InstancedBufferAttribute(new Float32Array(keys.length), 1));
    capsRef.current!.instanceMatrix.needsUpdate = true;
    legendsRef.current!.instanceMatrix.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tmp = useMemo(() => new Color(), []);
  useFrame((_, dt) => {
    let dirty = false;
    const glow = legendGeo.getAttribute('aGlow') as InstancedBufferAttribute;
    for (let i = 0; i < keys.length; i++) {
      const target = keyActivity.pressed.get(keys[i].code) ? 1 : 0;
      const prev = press[i];
      if (prev === target) continue;
      const next = Math.abs(prev - target) < 0.004 ? target : damp(prev, target, target ? 40 : 9, dt);
      press[i] = next;
      writeKey(i, Math.min(1, next));
      capsRef.current!.setColorAt(i, tmp.set(palette.keycap).lerp(new Color('#9a9a9a'), next * 0.5));
      glow.setX(i, next);
      dirty = true;
    }
    if (dirty) {
      capsRef.current!.instanceMatrix.needsUpdate = true;
      if (capsRef.current!.instanceColor) capsRef.current!.instanceColor.needsUpdate = true;
      legendsRef.current!.instanceMatrix.needsUpdate = true;
      glow.needsUpdate = true;
    }
  });

  return (
    <group position={[keyboard.x, 0, keyboard.z]} rotation-y={0.02}>
      {/* case */}
      <RoundedBox args={[width + 0.016, plateH, depth + 0.016]} radius={0.004} smoothness={3} position-y={plateH / 2} castShadow receiveShadow>
        <meshStandardMaterial color="#0a0a0a" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      {/* white backlight: one glowing pad under each key, so only the gaps between caps light up */}
      <instancedMesh ref={glowRef} args={[legendGeo, undefined, keys.length]} frustumCulled={false}>
        <meshBasicMaterial color="#f4f4f4" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={capsRef} args={[capGeo, undefined, keys.length]} castShadow>
        <meshStandardMaterial roughness={0.55} metalness={0.05} />
      </instancedMesh>
      <instancedMesh ref={legendsRef} args={[legendGeo, legendMat, keys.length]} frustumCulled={false} />
    </group>
  );
}
