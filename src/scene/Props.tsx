import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, DoubleSide, LatheGeometry, Shape, ShapeGeometry, Vector2, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { RoundedBox } from '@react-three/drei';
import { props } from '../config/desk';
import { useDesk } from '../state/store';
import { glowTexture, makeMoonTexture } from './textures';

/**
 * Desk props. ⚠ Placeholders until the photographs confirm what is really on the
 * desk (see config/desk.ts → props). Generic objects only — no characters or brands.
 */
export function Props() {
  return (
    <group>
      {props.headset.show && <Headset />}
      {props.plant.show && <Plant />}
      {props.moonLamp.show && <MoonLamp />}
      {props.mug.show && <Mug />}
      {props.phone.show && <Phone />}
    </group>
  );
}

const matte = { color: '#0c0c0c', roughness: 0.75, metalness: 0.05 } as const;

function Headset() {
  const p = props.headset;
  const R = 0.082;
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.yaw}>
      {/* stand */}
      <mesh position-y={0.006} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.058, 0.012, 48]} />
        <meshStandardMaterial color="#0e0e0f" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position-y={0.135} castShadow>
        <cylinderGeometry args={[0.0065, 0.0075, 0.25, 24]} />
        <meshStandardMaterial color="#0e0e0f" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position-y={0.262} rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[0.04, 0.007, 12, 40, Math.PI]} />
        <meshStandardMaterial color="#0e0e0f" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* headset hanging on the hook */}
      <group position-y={0.27 + 0.012 - R}>
        <mesh castShadow>
          <torusGeometry args={[R, 0.011, 16, 64, Math.PI]} />
          <meshStandardMaterial {...matte} />
        </mesh>
        <mesh position-y={0.002}>
          <torusGeometry args={[R - 0.012, 0.004, 8, 64, Math.PI]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (R + 0.004), -0.055, 0]}>
            <mesh position-y={0.03}>
              <boxGeometry args={[0.008, 0.06, 0.014]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.8} />
            </mesh>
            <mesh rotation-z={Math.PI / 2} castShadow>
              <cylinderGeometry args={[0.044, 0.044, 0.026, 40]} />
              <meshStandardMaterial {...matte} />
            </mesh>
            <mesh position-x={s * 0.0132} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.026, 0.026, 0.001, 32]} />
              <meshStandardMaterial color="#1b1b1b" roughness={0.25} metalness={0.8} />
            </mesh>
            <mesh position-x={-s * 0.017} rotation-y={Math.PI / 2}>
              <torusGeometry args={[0.031, 0.012, 16, 40]} />
              <meshStandardMaterial color="#151515" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Plant() {
  const p = props.plant;
  const pot = useMemo(
    () =>
      new LatheGeometry(
        [new Vector2(0, 0), new Vector2(0.046, 0), new Vector2(0.05, 0.004), new Vector2(0.058, 0.1), new Vector2(0.06, 0.112), new Vector2(0.054, 0.112), new Vector2(0.052, 0.1)],
        48,
      ),
    [],
  );
  const leaves = useMemo(() => {
    const out: { geo: ShapeGeometry; rot: number; tilt: number; color: string; s: number }[] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const h = 0.2 + ((i * 37) % 11) / 100;
      const w = 0.018 + ((i * 13) % 5) / 1000;
      const sh = new Shape();
      sh.moveTo(-w * 0.6, 0);
      sh.bezierCurveTo(-w * 1.1, h * 0.4, -w * 0.8, h * 0.8, 0, h);
      sh.bezierCurveTo(w * 0.8, h * 0.8, w * 1.1, h * 0.4, w * 0.6, 0);
      const geo = new ShapeGeometry(sh, 16);
      // bend the blade backwards a little and give it a central fold
      const pa = geo.attributes.position;
      for (let k = 0; k < pa.count; k++) {
        const y = pa.getY(k);
        const x = pa.getX(k);
        pa.setZ(k, -Math.pow(y / h, 2) * 0.03 + Math.abs(x) * 0.25);
      }
      geo.computeVertexNormals();
      out.push({ geo, rot: (i / n) * Math.PI * 2 + i * 0.3, tilt: 0.06 + (i % 3) * 0.06, color: i % 2 ? '#2e5435' : '#3b6b3f', s: 1 });
    }
    return out;
  }, []);
  return (
    <group position={[p.x, 0, p.z]}>
      <mesh geometry={pot} castShadow receiveShadow>
        <meshStandardMaterial color="#0d0d0d" roughness={0.6} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.1} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.053, 32]} />
        <meshStandardMaterial color="#1c140e" roughness={1} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position-y={0.098} rotation-y={l.rot}>
          <mesh geometry={l.geo} position-z={0.012} rotation-x={-l.tilt} castShadow>
            <meshStandardMaterial color={l.color} roughness={0.55} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MoonLamp() {
  const p = props.moonLamp;
  const moon = useMemo(() => makeMoonTexture(), []);
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current && !useDesk.getState().reducedMotion) ref.current.rotation.y += dt * 0.05;
  });
  return (
    <group position={[p.x, 0, p.z]}>
      <mesh position-y={0.008} castShadow receiveShadow>
        <cylinderGeometry args={[0.04, 0.045, 0.016, 40]} />
        <meshStandardMaterial color="#3a2a1d" roughness={0.6} />
      </mesh>
      <mesh position-y={0.032} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.022, 0.006, 12, 32]} />
        <meshStandardMaterial color="#3a2a1d" roughness={0.6} />
      </mesh>
      <mesh ref={ref} position-y={0.098}>
        <sphereGeometry args={[0.07, 64, 48]} />
        <meshStandardMaterial map={moon} emissiveMap={moon} emissive="#ffe9c9" emissiveIntensity={0.85} roughness={0.9} />
      </mesh>
      <pointLight position-y={0.1} color="#ffe2b8" intensity={0.35} distance={0.9} decay={2} />
    </group>
  );
}

function Mug() {
  const p = props.mug;
  const body = useMemo(
    () =>
      new LatheGeometry(
        [new Vector2(0, 0), new Vector2(0.038, 0), new Vector2(0.041, 0.004), new Vector2(0.042, 0.095), new Vector2(0.038, 0.095), new Vector2(0.037, 0.01), new Vector2(0, 0.01)],
        48,
      ),
    [],
  );
  const steam = useRef<Group>(null);
  useFrame(({ clock }) => {
    const g = steam.current;
    if (!g) return;
    const off = useDesk.getState().reducedMotion;
    g.visible = !off;
    g.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.25 + i / 3) % 1;
      c.position.set(Math.sin(t * 6 + i) * 0.008, 0.1 + t * 0.09, 0);
      c.scale.setScalar(0.03 + t * 0.05);
      ((c as Mesh).material as MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.12;
    });
  });
  return (
    <group position={[p.x, 0, p.z]} rotation-y={-0.6}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color="#111" roughness={0.45} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.0951} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.038, 0.042, 48]} />
        <meshStandardMaterial color="#e8e8e6" roughness={0.4} />
      </mesh>
      <mesh position-y={0.075} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.0375, 40]} />
        <meshStandardMaterial color="#1e120a" roughness={0.15} />
      </mesh>
      <mesh position={[0.042, 0.05, 0]} castShadow>
        <torusGeometry args={[0.024, 0.0065, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#111" roughness={0.45} />
      </mesh>
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} raycast={() => null}>
            <planeGeometry args={[1, 1.6]} />
            <meshBasicMaterial map={glowTexture()} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Phone() {
  const p = props.phone;
  return (
    <group position={[p.x, 0.003, p.z]} rotation-y={p.yaw}>
      <RoundedBox args={[0.072, 0.008, 0.152]} radius={0.0035} smoothness={4} position-y={0.004} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0a0a0a" roughness={0.12} metalness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
      </RoundedBox>
      <RoundedBox args={[0.03, 0.0025, 0.03]} radius={0.006} smoothness={3} position={[-0.014, 0.0085, -0.052]}>
        <meshStandardMaterial color="#111" roughness={0.2} metalness={0.6} />
      </RoundedBox>
      {[
        [-0.02, -0.046],
        [-0.008, -0.046],
        [-0.02, -0.058],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.0099, z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.0022, 0.0045, 24]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.1} metalness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
