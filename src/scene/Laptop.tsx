import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { laptop, palette } from '../config/desk';
import { ScreenSurface } from './ScreenSurface';
import { makeLaptopKeyboardTexture } from './textures';

/** HP Victus 15.6", black, on a low stand, lid open ~105°. */
export function Laptop() {
  const { glassH, baseW, baseD, baseH, lidH, lidT, lidAngle, standH, x, z } = laptop;
  const kb = useMemo(() => makeLaptopKeyboardTexture(), []);
  // The lid hinges at the back edge of the base and opens toward the viewer's eyes.
  const lidTilt = lidAngle - Math.PI / 2; // tilt back from vertical

  return (
    <group position={[x, 0, z]}>
      {/* stand: two black rails and a top plate */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (baseW / 2 - 0.03), standH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.018, standH, baseD * 0.9]} />
          <meshStandardMaterial color={palette.hardware} roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <group position-y={standH}>
        {/* base */}
        <RoundedBox args={[baseW, baseH, baseD]} radius={0.006} smoothness={3} position-y={baseH / 2} castShadow receiveShadow>
          <meshStandardMaterial color={palette.hardware} roughness={0.45} metalness={0.3} />
        </RoundedBox>
        {/* keyboard deck */}
        <mesh rotation-x={-Math.PI / 2} position={[0, baseH + 0.0004, -0.03]}>
          <planeGeometry args={[baseW * 0.88, baseD * 0.44]} />
          <meshStandardMaterial map={kb} emissiveMap={kb} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.6} />
        </mesh>
        {/* touchpad */}
        <mesh rotation-x={-Math.PI / 2} position={[0, baseH + 0.0004, baseD * 0.3]}>
          <planeGeometry args={[0.12, 0.07]} />
          <meshStandardMaterial color="#111" roughness={0.3} />
        </mesh>
        {/* lid */}
        <group position={[0, baseH, -baseD / 2 + 0.004]} rotation-x={-lidTilt}>
          <RoundedBox args={[baseW, lidH, lidT]} radius={0.003} smoothness={2} position={[0, lidH / 2, -lidT / 2]} castShadow>
            <meshStandardMaterial color={palette.hardware} roughness={0.45} metalness={0.3} />
          </RoundedBox>
          <group position={[0, lidH / 2 + 0.008, 0.0004]}>
            <ScreenSurface id="victus" height={glassH} light={0.8} />
          </group>
        </group>
      </group>
    </group>
  );
}
