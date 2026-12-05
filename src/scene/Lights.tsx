import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import type { AmbientLight, SpotLight } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { palette } from '../config/desk';
import { useDesk } from '../state/store';
import { damp, rig } from './rig';

RectAreaLightUniformsLib.init();

/**
 * Black & white lighting: one soft white key light from above-left, a low
 * ambient, and a studio environment made of white light panels (no HDR download)
 * so the black plastics and glass get readable highlights.
 */
export function Lights({ shadows }: { shadows: boolean }) {
  const key = useRef<SpotLight>(null);
  const amb = useRef<AmbientLight>(null);

  useEffect(() => {
    if (key.current) key.current.target.position.set(0, 0, -0.4);
    key.current?.target.updateMatrixWorld();
  }, []);

  useFrame((state, dt) => {
    const s = useDesk.getState();
    const introDone = s.phase !== 'loading';
    const target = introDone ? (s.lightsOn ? 1 : 0.12) : 0;
    rig.light = damp(rig.light, target, s.phase === 'intro' ? 1.6 : 4, dt);
    if (key.current) key.current.intensity = 9 * rig.light;
    if (amb.current) amb.current.intensity = 0.06 + 0.22 * rig.light;
    state.scene.environmentIntensity = 0.12 + 0.88 * rig.light;
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.2} color="#ffffff" />
      <spotLight
        ref={key}
        position={[-0.9, 1.9, 0.9]}
        angle={0.55}
        penumbra={0.9}
        intensity={9}
        distance={6}
        decay={1.2}
        color={palette.keyLight}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.01}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 3, 1]} rotation-x={Math.PI / 2} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#ffffff" position={[-3, 1, 1]} rotation-y={Math.PI / 2} scale={[2, 1, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#ffffff" position={[3, 1, -1]} rotation-y={-Math.PI / 2} scale={[2, 1, 1]} />
      </Environment>
    </>
  );
}
