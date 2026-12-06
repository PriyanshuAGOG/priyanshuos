import { Suspense, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, PerformanceMonitor } from '@react-three/drei';
import { ACESFilmicToneMapping, PCFSoftShadowMap } from 'three';
import { useDesk } from '../state/store';
import { Director } from './Director';
import { Keyboard } from './Keyboard';
import { Laptop } from './Laptop';
import { Lights } from './Lights';
import { Monitor } from './Monitor';
import { Mouse } from './Mouse';
import { NameSign } from './NameSign';
import { Props } from './Props';
import { Room } from './Room';

/** Tells the app the first frame is on screen, so the intro can start. */
function Ready({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(raf);
  }, [gl, onReady]);
  return null;
}

export default function DeskCanvas({ onReady }: { onReady: () => void }) {
  const mobile = useDesk((s) => s.mobile);
  const [dpr, setDpr] = useState(mobile ? 1.5 : 2);

  return (
    <Canvas
      className="desk-canvas"
      shadows={{ type: PCFSoftShadowMap }}
      dpr={[1, dpr]}
      camera={{ fov: mobile ? 46 : 36, near: 0.01, far: 30, position: [0, 0.6, 1.6] }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 1)}
      onPointerMissed={() => useDesk.getState().setHovered(null)}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.5))} />
      <Suspense fallback={null}>
        <Lights shadows />
        <Room />
        <Monitor id="work" light={0.9} />
        <Monitor id="takes" light={2.2} />
        <Laptop />
        <Keyboard />
        <Mouse />
        <Props />
        <NameSign />
        <ContactShadows position={[0, 0.0034, -0.38]} scale={[1.7, 0.78]} far={0.35} blur={2.2} opacity={0.55} resolution={mobile ? 512 : 1024} frames={1} />
        <Director />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
