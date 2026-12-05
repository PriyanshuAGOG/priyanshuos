import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, MeshBasicMaterial, type RectAreaLight } from 'three';
import { RoundedBox } from '@react-three/drei';
import { desk, monitor, monitors, palette, type ScreenId } from '../config/desk';
import { rgbSample } from '../rgb/rgb';
import { ScreenSurface } from './ScreenSurface';
import { makeDotsTexture, wallGlowTexture } from './textures';

/**
 * LG 24" 16:9 on its stand, with an RGB backlight strip on the back that washes
 * the wall behind it (lighting zone "monitors"). No logos: the real photographs
 * will decide which details get modelled.
 */
export function Monitor({ id, light }: { id: Extract<ScreenId, 'work' | 'takes'>; light: number }) {
  const p = monitors[id];
  const { glassW, glassH, bezel, chin, depth, centreY, baseW, baseD } = monitor;
  const panelW = glassW + bezel * 2;
  const panelH = glassH + bezel + chin;
  const panelCentreY = centreY - (chin - bezel) / 2;
  const neckH = centreY - panelH / 2 + 0.05;
  const dots = useMemo(() => makeDotsTexture(), []);

  const stripMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const wallMat = useMemo(
    () => new MeshBasicMaterial({ map: wallGlowTexture(), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  const lightRef = useRef<RectAreaLight>(null);
  useFrame(() => {
    rgbSample('monitors', p.x, stripMat.color);
    wallMat.color.copy(stripMat.color).multiplyScalar(0.5);
    if (lightRef.current) {
      lightRef.current.color.copy(stripMat.color);
      lightRef.current.intensity = 5;
    }
  });

  // Wall glow position: straight behind the monitor, on the wall plane.
  const wallZ = desk.wallZ + 0.003;

  return (
    <>
      <mesh position={[p.x * 1.08, centreY + 0.02, wallZ]} material={wallMat} raycast={() => null}>
        <planeGeometry args={[1.0, 0.8]} />
      </mesh>
      <group position={[p.x, 0, p.z]} rotation-y={p.yaw}>
        {/* base: low, wide, slightly sloped */}
        <RoundedBox args={[baseW, 0.01, baseD]} radius={0.0045} smoothness={4} position={[0, 0.005, -0.03]} castShadow receiveShadow>
          <meshStandardMaterial color={palette.hardware} roughness={0.3} metalness={0.55} />
        </RoundedBox>
        <mesh position={[0, 0.0105, -0.03]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[baseW * 0.92, baseD * 0.9]} />
          <meshStandardMaterial color="#121214" roughness={0.18} metalness={0.7} />
        </mesh>
        {/* neck (two-part, slightly leaning back) */}
        <RoundedBox args={[0.056, neckH, 0.02]} radius={0.006} smoothness={3} position={[0, neckH / 2 + 0.01, -0.085]} rotation-x={-0.06} castShadow>
          <meshStandardMaterial color={palette.hardware} roughness={0.35} metalness={0.55} />
        </RoundedBox>
        <group position={[0, panelCentreY, 0]}>
          {/* thin panel with a slim metal edge */}
          <RoundedBox args={[panelW, panelH, depth]} radius={0.0025} smoothness={3} position-z={-depth / 2} castShadow>
            <meshStandardMaterial color={palette.bezel} roughness={0.55} metalness={0.15} />
          </RoundedBox>
          <RoundedBox args={[panelW + 0.0012, panelH + 0.0012, 0.003]} radius={0.0015} smoothness={2} position-z={-depth + 0.0015}>
            <meshStandardMaterial color="#1c1c1e" roughness={0.3} metalness={0.8} />
          </RoundedBox>
          {/* back housing with vents and ports */}
          <RoundedBox args={[panelW * 0.66, panelH * 0.64, 0.032]} radius={0.012} smoothness={4} position={[0, -0.025, -depth - 0.015]} castShadow>
            <meshStandardMaterial color={palette.hardware} roughness={0.6} metalness={0.1} />
          </RoundedBox>
          <mesh position={[0, 0.04, -depth - 0.0315]} rotation-y={Math.PI}>
            <planeGeometry args={[panelW * 0.5, 0.012]} />
            <meshStandardMaterial map={dots} roughness={0.9} />
          </mesh>
          {/* RGB backlight ring on the back housing → lights the wall */}
          <group position={[0, -0.025, -depth - 0.0315]}>
            {[
              [0, panelH * 0.32 - 0.004, panelW * 0.6, 0.003],
              [0, -panelH * 0.32 + 0.004, panelW * 0.6, 0.003],
              [panelW * 0.33 - 0.004, 0, 0.003, panelH * 0.58],
              [-panelW * 0.33 + 0.004, 0, 0.003, panelH * 0.58],
            ].map(([x, y, w, h], i) => (
              <mesh key={i} position={[x, y, -0.0005]} rotation-y={Math.PI} material={stripMat}>
                <planeGeometry args={[w, h]} />
              </mesh>
            ))}
            <rectAreaLight ref={lightRef} args={['#ffffff', 5, panelW * 0.62, panelH * 0.6]} position-z={-0.004} />
          </group>
          {/* power LED */}
          <mesh position={[panelW / 2 - 0.02, -panelH / 2 + 0.004, 0.0002]}>
            <planeGeometry args={[0.003, 0.0012]} />
            <meshBasicMaterial color="#fff" toneMapped={false} />
          </mesh>
          <group position={[0, (chin - bezel) / 2, 0.0003]}>
            <ScreenSurface id={id} height={glassH} light={light} />
          </group>
        </group>
      </group>
    </>
  );
}
