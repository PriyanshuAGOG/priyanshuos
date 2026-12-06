import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  Vector2,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type PointLight,
} from 'three';
import { phone as phoneSpec, props } from '../config/desk';
import { rgbSample } from '../rgb/rgb';
import { useProps } from '../state/props';
import { useDesk } from '../state/store';
import { Draggable } from './Draggable';
import { damp } from './rig';
import { ScreenSurface } from './ScreenSurface';
import { glowTexture, makeMoonTexture } from './textures';

/**
 * Desk props. ⚠ Placeholders until the photographs confirm what is really on the
 * desk (see config/desk.ts → props). Generic objects only — no characters or brands.
 * Every prop can be dragged around the desk; a click does something:
 *   headset → put on / take off (turns the site's sound on / off)
 *   lamp → on / off · plant → rustles · mug → a sip (and a refill) · phone → lean in to it
 */
export function Props() {
  return (
    <group>
      {props.headset.show && <Headset />}
      {props.plant.show && <Plant />}
      {props.moonLamp.show && <MoonLamp />}
      {props.mug.show && <Mug />}
      {props.phone.show && <PhoneDevice />}
    </group>
  );
}

const matte = { color: '#0c0c0c', roughness: 0.75, metalness: 0.05 } as const;

function Headset() {
  const p = props.headset;
  const R = 0.082;
  const cans = useRef<Group>(null);
  const ringMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  useFrame((_, dt) => {
    const on = useProps.getState().headsetOn;
    const g = cans.current;
    if (g) {
      g.position.y = damp(g.position.y, 0.27 + 0.012 - R + (on ? 0.13 : 0), 6, dt);
      g.rotation.x = damp(g.rotation.x, on ? 0.5 : 0, 6, dt);
      g.rotation.y = damp(g.rotation.y, on ? -p.yaw : 0, 6, dt);
    }
    rgbSample('desk', p.x, ringMat.color);
  });
  const tap = () => {
    const on = !useProps.getState().headsetOn;
    useProps.getState().set({ headsetOn: on });
    const d = useDesk.getState();
    if (d.soundOn !== on) d.toggleSound();
    d.toast(on ? 'Headphones on · sound on' : 'Headphones back on the stand · sound off');
  };
  return (
    <Draggable id="headset" radius={0.06} onTap={tap}>
    <group rotation-y={p.yaw}>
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
      <group ref={cans} position-y={0.27 + 0.012 - R}>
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
            {/* RGB ring on the outside of each earcup */}
            <mesh position-x={s * 0.0136} rotation-y={Math.PI / 2} material={ringMat}>
              <ringGeometry args={[0.03, 0.033, 40]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
    </Draggable>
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
  const foliage = useRef<Group>(null);
  const rustle = useRef(0);
  useFrame(({ clock }, dt) => {
    rustle.current = damp(rustle.current, 0, 1.6, dt);
    const g = foliage.current;
    if (!g) return;
    const k = rustle.current;
    g.rotation.z = Math.sin(clock.elapsedTime * 9) * 0.06 * k;
    g.rotation.x = Math.cos(clock.elapsedTime * 7) * 0.05 * k;
  });
  void p;
  return (
    <Draggable id="plant" radius={0.06} onTap={() => (rustle.current = 1)}>
    <group>
      <mesh geometry={pot} castShadow receiveShadow>
        <meshStandardMaterial color="#0d0d0d" roughness={0.6} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.1} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.053, 32]} />
        <meshStandardMaterial color="#1c140e" roughness={1} />
      </mesh>
      <group ref={foliage} position-y={0.098}>
        {leaves.map((l, i) => (
          <group key={i} rotation-y={l.rot}>
            <mesh geometry={l.geo} position-z={0.012} rotation-x={-l.tilt} castShadow>
              <meshStandardMaterial color={l.color} roughness={0.55} side={DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
    </Draggable>
  );
}

function MoonLamp() {
  const p = props.moonLamp;
  const moon = useMemo(() => makeMoonTexture(), []);
  const ref = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const level = useRef(1);
  useFrame((_, dt) => {
    if (ref.current && !useDesk.getState().reducedMotion) ref.current.rotation.y += dt * 0.05;
    level.current = damp(level.current, useProps.getState().lampOn ? 1 : 0, 8, dt);
    if (ref.current) (ref.current.material as MeshStandardMaterial).emissiveIntensity = 0.04 + 0.81 * level.current;
    if (light.current) light.current.intensity = 0.35 * level.current;
  });
  void p;
  const tap = () => {
    const on = !useProps.getState().lampOn;
    useProps.getState().set({ lampOn: on });
    useDesk.getState().toast(on ? 'Moon lamp on' : 'Moon lamp off');
  };
  return (
    <Draggable id="moonLamp" radius={0.07} onTap={tap}>
    <group>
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
      <pointLight ref={light} position-y={0.1} color="#ffe2b8" intensity={0.35} distance={0.9} decay={2} />
    </group>
    </Draggable>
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
  const cup = useRef<Group>(null);
  const coffeeRef = useRef<Mesh>(null);
  const sip = useRef(0);
  useFrame(({ clock }, dt) => {
    sip.current = Math.max(0, sip.current - dt * 1.4);
    const k = Math.sin(Math.min(1, sip.current) * Math.PI);
    if (cup.current) {
      cup.current.position.y = k * 0.06;
      cup.current.rotation.z = k * 0.5;
    }
    const level = useProps.getState().coffee;
    if (coffeeRef.current) {
      coffeeRef.current.visible = level > 0.02;
      coffeeRef.current.position.y = 0.012 + level * 0.063;
    }
    const g = steam.current;
    if (!g) return;
    const off = useDesk.getState().reducedMotion || level <= 0.02;
    g.visible = !off;
    g.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.25 + i / 3) % 1;
      c.position.set(Math.sin(t * 6 + i) * 0.008, 0.1 + t * 0.09, 0);
      c.scale.setScalar(0.03 + t * 0.05);
      ((c as Mesh).material as MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.12;
    });
  });
  void p;
  const tap = () => {
    const st = useProps.getState();
    if (st.coffee <= 0.02) {
      st.set({ coffee: 1 });
      useDesk.getState().toast('Refilled. Fresh coffee.');
      return;
    }
    sip.current = 1;
    const left = Math.max(0, st.coffee - 0.25);
    st.set({ coffee: left });
    if (left <= 0.02) useDesk.getState().toast('Empty. Click again for a refill.');
  };
  return (
    <Draggable id="mug" radius={0.055} onTap={tap}>
    <group ref={cup} rotation-y={-0.6}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color="#111" roughness={0.45} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.0951} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.038, 0.042, 48]} />
        <meshStandardMaterial color="#e8e8e6" roughness={0.4} />
      </mesh>
      <mesh ref={coffeeRef} position-y={0.075} rotation-x={-Math.PI / 2}>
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
    </Draggable>
  );
}

/**
 * The phone lies face-up next to the keyboard. Its screen is a live DOM screen
 * (id "phone") like the monitors: click it to lean in and use it.
 */
/** A rounded rectangle in the XY plane, centred on the origin. */
function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const PHONE_CORNER = 0.0085; // plan-view corner radius of the body, like a current flagship

function PhoneDevice() {
  const p = props.phone;
  const { bodyW, bodyL, bodyT, glassH } = phoneSpec;
  const tap = () => useDesk.getState().focusScreen('phone');
  const bevel = 0.0012;
  const body = useMemo(() => {
    const g = new ExtrudeGeometry(roundedRect(bodyW - bevel * 2, bodyL - bevel * 2, PHONE_CORNER - bevel), {
      depth: bodyT - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 16,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return g;
  }, [bodyW, bodyL, bodyT]);
  const front = useMemo(() => {
    const g = new ShapeGeometry(roundedRect(bodyW - 0.0016, bodyL - 0.0016, PHONE_CORNER - 0.0008), 16);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [bodyW, bodyL]);
  return (
    <Draggable id="phone" radius={0.06} onTap={tap}>
      <group position-y={0.003} rotation-y={p.yaw}>
        <mesh geometry={body} castShadow receiveShadow>
          <meshPhysicalMaterial color="#0b0b0c" roughness={0.18} metalness={0.6} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        {/* side buttons */}
        <mesh position={[bodyW / 2 + 0.0004, bodyT / 2, -0.03]}>
          <boxGeometry args={[0.001, 0.0022, 0.018]} />
          <meshStandardMaterial color="#222" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[-bodyW / 2 - 0.0004, bodyT / 2, -0.035]}>
          <boxGeometry args={[0.001, 0.0022, 0.03]} />
          <meshStandardMaterial color="#222" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* black glass front (same rounded outline as the body), then the live screen; the screen draws its own punch-hole camera */}
        <mesh geometry={front} position-y={bodyT + 0.0002}>
          <meshStandardMaterial color="#020202" roughness={0.05} metalness={0.3} />
        </mesh>
        <group rotation-x={-Math.PI / 2} position-y={bodyT + 0.0005}>
          <ScreenSurface id="phone" height={glassH} light={0.25} />
        </group>
      </group>
    </Draggable>
  );
}
