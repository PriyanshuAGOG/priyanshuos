import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, type MeshBasicMaterial, type RectAreaLight } from 'three';
import { RoundedBox } from '@react-three/drei';
import { desk, mat, palette } from '../config/desk';
import { useDesk } from '../state/store';
import { rig } from './rig';
import { rgbSample } from '../rgb/rgb';
import { Color } from 'three';
import { makeGlowTexture, makeWoodTexture } from './textures';

/** Wall, floor, the desk itself, the mat, and the white LED strip that washes the wall. */
export function Room() {
  const wood = useMemo(() => makeWoodTexture(), []);
  const glow = useMemo(() => makeGlowTexture(), []);
  const washRef = useRef<RectAreaLight>(null);
  const glowRef = useRef<MeshBasicMaterial>(null);
  const stripRef = useRef<MeshBasicMaterial>(null);
  const floorY = -desk.legHeight;
  const backZ = -desk.depth;

  const c = useMemo(() => new Color(), []);
  useFrame(() => {
    // The desk strip is an RGB zone: it stays lit when the room lights go off.
    rgbSample('desk', 0, c);
    const intro = Math.min(1, rig.light * 3);
    if (washRef.current) {
      washRef.current.color.copy(c);
      washRef.current.intensity = 6 * intro;
    }
    if (glowRef.current) {
      glowRef.current.color.copy(c);
      glowRef.current.opacity = 0.3 * intro;
    }
    if (stripRef.current) stripRef.current.color.copy(c).multiplyScalar(intro);
  });

  const toggle = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (useDesk.getState().phase === 'overview') useDesk.getState().toggleLights();
  };

  return (
    <group>
      {/* wall */}
      <mesh position={[0, 0.6, desk.wallZ]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color={palette.wall} roughness={0.92} />
      </mesh>
      {/* wall wash glow (fake bloom) */}
      <mesh position={[0, 0.45, desk.wallZ + 0.002]} raycast={() => null}>
        <planeGeometry args={[2.6, 1.1]} />
        <meshBasicMaterial ref={glowRef} map={glow} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, floorY, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.95} />
      </mesh>

      {/* desk top */}
      <mesh position={[0, -desk.thickness / 2, -desk.depth / 2]} receiveShadow castShadow>
        <boxGeometry args={[desk.width, desk.thickness, desk.depth]} />
        <meshStandardMaterial map={wood} roughness={0.62} metalness={0} color="#bfa89a" />
      </mesh>
      {/* black steel legs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (desk.width / 2 - 0.05), floorY / 2 - desk.thickness / 2, -desk.depth / 2 + sz * (desk.depth / 2 - 0.05)]} castShadow>
            <boxGeometry args={[0.04, desk.legHeight - desk.thickness, 0.04]} />
            <meshStandardMaterial color="#0c0c0c" roughness={0.5} metalness={0.6} />
          </mesh>
        )),
      )}

      {/* desk mat */}
      <RoundedBox args={[mat.width, mat.thickness, mat.depth]} radius={0.0015} smoothness={2} position={[mat.x, mat.thickness / 2, mat.z]} receiveShadow>
        <meshStandardMaterial color={palette.mat} roughness={0.95} />
      </RoundedBox>

      {/* LED strip along the back edge, facing the wall. Click it to switch the room lights. */}
      <group position={[0, 0.012, backZ + 0.012]}>
        <mesh>
          <boxGeometry args={[desk.width - 0.1, 0.008, 0.012]} />
          <meshBasicMaterial ref={stripRef} color="#fff" toneMapped={false} />
        </mesh>
        <mesh onClick={toggle} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')} visible={false}>
          <boxGeometry args={[desk.width - 0.1, 0.06, 0.08]} />
        </mesh>
        <rectAreaLight ref={washRef} args={['#ffffff', 6, desk.width - 0.1, 0.02]} position={[0, 0.01, -0.01]} rotation-x={0.35} />
      </group>
    </group>
  );
}
