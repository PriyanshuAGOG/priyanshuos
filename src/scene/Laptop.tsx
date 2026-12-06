import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MeshBasicMaterial, MeshStandardMaterial, type Group } from 'three';
import { RoundedBox } from '@react-three/drei';
import { laptop, palette, stand, standFrontH } from '../config/desk';
import { rgbSample } from '../rgb/rgb';
import { useDesk } from '../state/store';
import { ScreenSurface } from './ScreenSurface';
import { makeDotsTexture, makeLaptopKeyboardTexture, makeMeshGrilleTexture } from './textures';

/** A spinning RGB fan seen through the stand's mesh deck. */
function Fan({ x, z, r, ringMat }: { x: number; z: number; r: number; ringMat: MeshBasicMaterial }) {
  const rotor = useRef<Group>(null);
  useFrame((_, dt) => {
    if (rotor.current && !useDesk.getState().reducedMotion) rotor.current.rotation.y += dt * 9;
  });
  return (
    <group position={[x, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.0012} material={ringMat}>
        <ringGeometry args={[r * 0.93, r, 64]} />
      </mesh>
      <group ref={rotor} position-y={0.004}>
        <mesh>
          <cylinderGeometry args={[r * 0.28, r * 0.28, 0.006, 32]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.6} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} rotation-y={(i / 9) * Math.PI * 2}>
            <mesh position={[0, 0, -r * 0.6]} rotation-z={0.35}>
              <boxGeometry args={[r * 0.32, 0.0012, r * 0.62]} />
              <meshStandardMaterial color="#141414" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Big laptop cooling stand with the HP Victus on it. The stand's fans sit under a
 * perforated deck; their RGB glow and the deck's rim light are lighting zone "stand".
 * The laptop's keyboard backlight is zone "laptop".
 */
export function Laptop() {
  const { glassH, baseW, baseD, baseH, lidH, lidT, lidAngle } = laptop;
  const { width: sw, depth: sd, tilt, thickness: st } = stand;
  const frontH = standFrontH;

  const kb = useMemo(() => makeLaptopKeyboardTexture(), []);
  const grille = useMemo(() => {
    const t = makeMeshGrilleTexture();
    t.repeat.set(sw / 0.06, sd / 0.06);
    return t;
  }, [sw, sd]);
  const dots = useMemo(() => makeDotsTexture(), []);

  const rimMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const fanMat = useMemo(() => new MeshBasicMaterial({ color: '#fff', toneMapped: false }), []);
  const kbMat = useMemo(
    () => new MeshStandardMaterial({ map: kb, emissiveMap: kb, emissive: new Color('#fff'), emissiveIntensity: 0.9, roughness: 0.6 }),
    [kb],
  );
  const c = useMemo(() => new Color(), []);
  useFrame(() => {
    rgbSample('stand', stand.x - sw / 2, rimMat.color);
    rgbSample('stand', stand.x, fanMat.color);
    rgbSample('laptop', stand.x, c);
    kbMat.emissive.copy(c);
    kbMat.emissiveIntensity = 0.95;
  });

  const lidTilt = lidAngle - Math.PI / 2;
  // Where the back of the deck ends up, for the rear legs.
  const backY = frontH + sd * Math.sin(tilt);
  const backZ = sd / 2 - sd * Math.cos(tilt);

  return (
    <group position={[stand.x, 0, stand.z]}>
      {/* riser legs: four aluminium posts with feet and cross braces */}
      {[-1, 1].map((sx) =>
        [
          [sd / 2 - 0.03, frontH - st],
          [backZ + 0.03, backY - st],
        ].map(([z, h], i) => (
          <group key={`${sx}${i}`} position={[sx * (sw / 2 - 0.03), 0, z]}>
            <mesh position-y={h / 2} castShadow>
              <boxGeometry args={[0.018, h, 0.018]} />
              <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.75} />
            </mesh>
            <mesh position-y={0.004} castShadow>
              <boxGeometry args={[0.034, 0.008, 0.034]} />
              <meshStandardMaterial color="#080808" roughness={0.85} />
            </mesh>
          </group>
        )),
      )}
      {[-1, 1].map((sx) => (
        <mesh key={`b${sx}`} position={[sx * (sw / 2 - 0.03), 0.035, (sd / 2 - 0.03 + backZ + 0.03) / 2]} castShadow>
          <boxGeometry args={[0.012, 0.012, sd / 2 - 0.03 - (backZ + 0.03)]} />
          <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.75} />
        </mesh>
      ))}
      <mesh position={[0, 0.035, backZ + 0.03]} castShadow>
        <boxGeometry args={[sw - 0.06, 0.012, 0.012]} />
        <meshStandardMaterial color="#141416" roughness={0.35} metalness={0.75} />
      </mesh>

      {/* tilted deck, hinged at the front edge */}
      <group position={[0, frontH, sd / 2]} rotation-x={tilt}>
        {/* frame rails */}
        {[
          [0, -0.009, sw, 0.018],
          [0, -sd + 0.009, sw, 0.018],
        ].map(([x, z, w, d], i) => (
          <RoundedBox key={`h${i}`} args={[w, st, d]} radius={0.004} smoothness={3} position={[x, -st / 2, z]} castShadow receiveShadow>
            <meshStandardMaterial color="#0a0a0a" roughness={0.45} metalness={0.3} />
          </RoundedBox>
        ))}
        {[-1, 1].map((s) => (
          <RoundedBox key={`v${s}`} args={[0.016, st, sd]} radius={0.004} smoothness={3} position={[s * (sw / 2 - 0.008), -st / 2, -sd / 2]} castShadow receiveShadow>
            <meshStandardMaterial color="#0a0a0a" roughness={0.45} metalness={0.3} />
          </RoundedBox>
        ))}
        {/* floor of the stand, with the fans */}
        <mesh position={[0, -st + 0.001, -sd / 2]} receiveShadow>
          <boxGeometry args={[sw - 0.02, 0.002, sd - 0.02]} />
          <meshStandardMaterial color="#050505" roughness={0.9} />
        </mesh>
        <group position-y={-st + 0.002}>
          <Fan x={-0.095} z={-sd / 2} r={0.075} ringMat={fanMat} />
          <Fan x={0.095} z={-sd / 2} r={0.075} ringMat={fanMat} />
        </group>
        {/* perforated metal deck (alpha-tested holes show the fans below) */}
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.0015, -sd / 2]} receiveShadow castShadow>
          <planeGeometry args={[sw - 0.03, sd - 0.034]} />
          <meshStandardMaterial color="#1a1a1c" metalness={0.8} roughness={0.4} alphaMap={grille} alphaTest={0.5} side={2} />
        </mesh>
        {/* RGB rim along the sides and front */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (sw / 2 + 0.0004), -st / 2, -sd / 2]} material={rimMat}>
            <boxGeometry args={[0.0009, 0.003, sd - 0.02]} />
          </mesh>
        ))}
        <mesh position={[0, -st / 2, 0.0004]} material={rimMat}>
          <boxGeometry args={[sw - 0.04, 0.003, 0.0009]} />
        </mesh>
        {/* front ledges the laptop rests against */}
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.05, 0.014, 0.01]} radius={0.003} smoothness={2} position={[s * (sw / 2 - 0.07), 0.005, -0.006]} castShadow>
            <meshStandardMaterial color="#0c0c0c" roughness={0.5} />
          </RoundedBox>
        ))}
        {/* fan speed buttons on the front rail */}
        {[0, 1].map((i) => (
          <mesh key={i} position={[0.03 + i * 0.012, 0.0003, -0.009]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.0032, 20]} />
            <meshStandardMaterial color="#222" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}

        {/* ---------------- HP Victus ---------------- */}
        <group position={[0, 0.002, -0.013 - baseD / 2]}>
          <RoundedBox args={[baseW, baseH, baseD]} radius={0.005} smoothness={4} position-y={baseH / 2} castShadow receiveShadow>
            <meshStandardMaterial color={palette.hardware} roughness={0.42} metalness={0.35} />
          </RoundedBox>
          {/* keyboard deck, backlit by the "laptop" lighting zone */}
          <mesh rotation-x={-Math.PI / 2} position={[0, baseH + 0.0003, -0.032]} material={kbMat}>
            <planeGeometry args={[baseW * 0.9, baseD * 0.42]} />
          </mesh>
          {/* touchpad */}
          <mesh rotation-x={-Math.PI / 2} position={[0, baseH + 0.0003, baseD * 0.27]}>
            <planeGeometry args={[0.125, 0.078]} />
            <meshStandardMaterial color="#121213" roughness={0.25} metalness={0.2} />
          </mesh>
          {/* rear vents */}
          <mesh position={[0, baseH * 0.5, -baseD / 2 - 0.0004]} rotation-y={Math.PI}>
            <planeGeometry args={[baseW * 0.7, baseH * 0.55]} />
            <meshStandardMaterial map={dots} roughness={0.8} />
          </mesh>
          {/* side ports */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-baseW / 2 - 0.0004, baseH * 0.5, -0.06 + i * 0.022]} rotation-y={-Math.PI / 2}>
              <planeGeometry args={[0.012, 0.0045]} />
              <meshBasicMaterial color="#000" />
            </mesh>
          ))}
          {/* status LED */}
          <mesh position={[baseW / 2 - 0.03, baseH * 0.55, baseD / 2 + 0.0004]}>
            <planeGeometry args={[0.004, 0.0012]} />
            <meshBasicMaterial color="#fff" toneMapped={false} />
          </mesh>
          {/* hinge */}
          <mesh position={[0, baseH + 0.003, -baseD / 2 + 0.006]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.0055, 0.0055, baseW * 0.8, 24]} />
            <meshStandardMaterial color="#0b0b0b" roughness={0.35} metalness={0.6} />
          </mesh>
          {/* lid */}
          <group position={[0, baseH + 0.003, -baseD / 2 + 0.006]} rotation-x={-lidTilt}>
            <RoundedBox args={[baseW, lidH, lidT]} radius={0.003} smoothness={3} position={[0, lidH / 2, -lidT / 2]} castShadow>
              <meshStandardMaterial color={palette.hardware} roughness={0.4} metalness={0.35} />
            </RoundedBox>
            {/* webcam */}
            <mesh position={[0, lidH - 0.0055, 0.0002]}>
              <circleGeometry args={[0.0018, 20]} />
              <meshStandardMaterial color="#020202" roughness={0.1} metalness={0.5} />
            </mesh>
            <group position={[0, lidH / 2 + 0.006, 0.0004]}>
              <ScreenSurface id="victus" height={glassH} light={0.8} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
