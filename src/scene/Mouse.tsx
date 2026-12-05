import { mouse, palette } from '../config/desk';

/** White gaming mouse: half-ellipsoid shell, black wheel, a white glow line at the back. */
export function Mouse() {
  return (
    <group position={[mouse.x, 0.003, mouse.z]} rotation-y={-0.08}>
      <mesh scale={[0.033, 0.021, 0.062]} castShadow receiveShadow>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={palette.mouse} roughness={0.38} metalness={0.02} />
      </mesh>
      {/* button split */}
      <mesh position={[0, 0.0175, -0.032]} rotation-x={-0.45}>
        <boxGeometry args={[0.0012, 0.004, 0.034]} />
        <meshStandardMaterial color="#cfcfcf" roughness={0.6} />
      </mesh>
      {/* scroll wheel */}
      <mesh position={[0, 0.0185, -0.03]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.0045, 0.0045, 0.006, 20]} />
        <meshStandardMaterial color="#111" roughness={0.6} />
      </mesh>
      {/* rear light */}
      <mesh position={[0, 0.006, 0.0565]} rotation-x={-0.5}>
        <planeGeometry args={[0.022, 0.0016]} />
        <meshBasicMaterial color="#fff" toneMapped={false} />
      </mesh>
    </group>
  );
}
