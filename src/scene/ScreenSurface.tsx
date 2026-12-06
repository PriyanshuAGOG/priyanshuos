import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { MeshBasicMaterial, NoBlending, ShaderMaterial, Shape, ShapeGeometry, type Mesh } from 'three';
import { screenAspect, type ScreenId } from '../config/desk';
import { screenSlots } from '../lib/screens';
import { dragGuard } from '../state/props';
import { useDesk } from '../state/store';
import { damp, rig } from './rig';
import { makeGlareTexture } from './textures';

/**
 * One screen's glass. It does not draw the screen content: it punches a fully
 * transparent hole in the canvas (alpha 0) so the live HTML layered *under* the
 * canvas shows through, perfectly occluded by anything in front of it.
 * On top sit a glare streak, a power/dim layer and a hover outline.
 */
let glare: ReturnType<typeof makeGlareTexture> | null = null;

export function ScreenSurface({ id, height, light = 1.2 }: { id: ScreenId; height: number; light?: number }) {
  const width = height * screenAspect[id]; // exact aspect so the focused hand-off is pixel-exact
  const glassRef = useRef<Mesh>(null);
  const dimRef = useRef<Mesh>(null);
  const glareRef = useRef<Mesh>(null);
  const outlineRef = useRef<Mesh>(null);
  const lightRef = useRef<{ intensity: number }>(null);

  // Writes rgba(0,0,0,0) — NoBlending copies the 0 alpha straight into the canvas.
  const punch = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }',
        blending: NoBlending,
      }),
    [],
  );

  // Fresnel reflection on the glass: stronger at grazing angles, gone when leaning in.
  const fresnel = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uOpacity: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV; varying vec2 vUv;
          void main(){
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vV = normalize(cameraPosition - wp.xyz);
            vUv = uv;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
          void main(){
            float f = pow(1.0 - abs(dot(vN, vV)), 4.0);
            float top = smoothstep(0.2, 1.0, vUv.y) * 0.04;
            float a = (0.012 + 0.22 * f + top) * uOpacity;
            gl_FragColor = vec4(vec3(0.92), a);
          }`,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  const outline = useMemo(() => {
    const t = 0.0035;
    const o = 0.0025;
    const s = new Shape();
    const W = width / 2 + o + t;
    const H = height / 2 + o + t;
    s.moveTo(-W, -H).lineTo(W, -H).lineTo(W, H).lineTo(-W, H).lineTo(-W, -H);
    const hole = new Shape();
    const w = width / 2 + o;
    const h = height / 2 + o;
    hole.moveTo(-w, -h).lineTo(-w, h).lineTo(w, h).lineTo(w, -h).lineTo(-w, -h);
    s.holes.push(hole);
    return new ShapeGeometry(s);
  }, [width, height]);

  if (!glare) glare = makeGlareTexture();

  useEffect(() => {
    const slot = screenSlots[id];
    slot.mesh = glassRef.current;
    slot.glassW = width;
    slot.glassH = height;
    return () => {
      slot.mesh = null;
    };
  }, [id, width, height]);

  useFrame((_, dt) => {
    const s = useDesk.getState();
    const power = s.power[id];
    const isFocus = s.focus === id && s.phase !== 'overview';
    const hoverTarget = s.hovered === id && s.phase === 'overview' ? 1 : 0;
    rig.hover[id] = damp(rig.hover[id], hoverTarget, 10, dt);
    const h = rig.hover[id];

    // Power-off black + slight dimming of screens you're not looking at.
    const offFocus = s.focus && s.focus !== id ? rig.focus * 0.55 : 0;
    (dimRef.current!.material as MeshBasicMaterial).opacity = Math.min(1, 1 - power + offFocus);
    // Glare fades out as we lean in, so the DOM hand-off is invisible.
    const glareOpacity = (isFocus ? 1 - rig.focus : 1) * (0.07 + h * 0.05) * power;
    (glareRef.current!.material as MeshBasicMaterial).opacity = glareOpacity;
    (outlineRef.current!.material as MeshBasicMaterial).opacity = h * 0.85;
    fresnel.uniforms.uOpacity.value = (isFocus ? 1 - rig.focus : 1) * Math.max(0.3, power);
    if (lightRef.current) lightRef.current.intensity = light * power;
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useDesk.getState().phase !== 'overview') return;
    useDesk.getState().setHovered(id);
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    if (useDesk.getState().hovered === id) useDesk.getState().setHovered(null);
    document.body.style.cursor = '';
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (performance.now() < dragGuard.until) return;
    document.body.style.cursor = '';
    useDesk.getState().focusScreen(id);
  };

  return (
    <group>
      <mesh ref={glassRef} material={punch} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <planeGeometry args={[width, height]} />
      </mesh>
      <mesh ref={glareRef} position-z={0.0006} raycast={() => null}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={glare} transparent opacity={0.07} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position-z={0.0007} material={fresnel} raycast={() => null}>
        <planeGeometry args={[width, height]} />
      </mesh>
      <mesh ref={dimRef} position-z={0.0004} raycast={() => null}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#000" transparent opacity={1} depthWrite={false} />
      </mesh>
      <mesh ref={outlineRef} geometry={outline} position-z={0.0008} raycast={() => null}>
        <meshBasicMaterial color="#fff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* The screen lights the desk in front of it. RectAreaLight emits along its −z. */}
      <rectAreaLight ref={lightRef as never} args={['#ffffff', light, width, height]} position-z={0.01} rotation-y={Math.PI} />
    </group>
  );
}
