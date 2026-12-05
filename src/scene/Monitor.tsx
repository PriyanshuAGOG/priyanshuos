import { RoundedBox } from '@react-three/drei';
import { monitor, monitors, palette, type ScreenId } from '../config/desk';
import { ScreenSurface } from './ScreenSurface';

/**
 * LG 24" 16:9 on its stand. Geometry comes entirely from config/desk.ts.
 * No logos: the real photographs will decide which details get modelled.
 */
export function Monitor({ id, light }: { id: Extract<ScreenId, 'work' | 'takes'>; light: number }) {
  const p = monitors[id];
  const { glassW, glassH, bezel, chin, depth, centreY, baseW, baseD } = monitor;
  const panelW = glassW + bezel * 2;
  const panelH = glassH + bezel + chin;
  // Glass centre sits `chin - bezel` above the panel centre.
  const panelCentreY = centreY - (chin - bezel) / 2;
  const neckH = centreY - panelH / 2 + 0.04;

  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.yaw}>
      {/* base */}
      <RoundedBox args={[baseW, 0.012, baseD]} radius={0.005} smoothness={3} position={[0, 0.006, -0.02]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.hardware} roughness={0.35} metalness={0.4} />
      </RoundedBox>
      {/* neck */}
      <mesh position={[0, neckH / 2 + 0.012, -0.075]} castShadow>
        <boxGeometry args={[0.05, neckH, 0.022]} />
        <meshStandardMaterial color={palette.hardware} roughness={0.4} metalness={0.5} />
      </mesh>
      <group position={[0, panelCentreY, 0]}>
        {/* panel body with a slightly thicker back housing */}
        <RoundedBox args={[panelW, panelH, depth]} radius={0.003} smoothness={2} position-z={-depth / 2} castShadow>
          <meshStandardMaterial color={palette.bezel} roughness={0.5} metalness={0.2} />
        </RoundedBox>
        <RoundedBox args={[panelW * 0.62, panelH * 0.6, 0.03]} radius={0.01} smoothness={3} position={[0, -0.02, -depth - 0.014]} castShadow>
          <meshStandardMaterial color={palette.hardware} roughness={0.55} metalness={0.15} />
        </RoundedBox>
        {/* power LED, white */}
        <mesh position={[panelW / 2 - 0.02, -panelH / 2 + 0.004, 0.0002]}>
          <planeGeometry args={[0.003, 0.0012]} />
          <meshBasicMaterial color="#fff" toneMapped={false} />
        </mesh>
        <group position={[0, (chin - bezel) / 2, 0.0003]}>
          <ScreenSurface id={id} height={glassH} light={light} />
        </group>
      </group>
    </group>
  );
}
