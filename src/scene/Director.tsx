import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Matrix4, Vector3, type PerspectiveCamera } from 'three';
import { SCREEN_IDS, screenAspect, type ScreenId } from '../config/desk';
import { rectToQuadMatrix3d, screenBox, type Pt } from '../lib/homography';
import { screenSlots } from '../lib/screens';
import { useDesk } from '../state/store';
import { damp, easeInOutCubic, easeOutQuint, rig } from './rig';

const DEG = Math.PI / 180;

/** Debug: `?cam=px,py,pz,tx,ty,tz` pins the desk-view camera (used for close-up checks). */
const DEBUG_CAM = (() => {
  const v = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
  return v && v.length === 6 && v.every(Number.isFinite) ? v : null;
})();
const INTRO_SECONDS = 4.2;
const FOCUS_SECONDS = 0.95;
const RETURN_SECONDS = 0.8;

interface Pose {
  pos: Vector3;
  target: Vector3;
  up: Vector3;
}
const pose = (): Pose => ({ pos: new Vector3(), target: new Vector3(), up: new Vector3(0, 1, 0) });

/** Where the camera sits at the desk: framed so the whole desk fits any aspect ratio. */
function overviewPose(cam: PerspectiveCamera, mobile: boolean, out: Pose, yaw = 0, pitch = 0, distScale = 1) {
  const tv = Math.tan((cam.fov * DEG) / 2);
  const th = tv * cam.aspect;
  // Desktop: a seated, slightly raised view. Mobile (portrait): close to top-down.
  const target = mobile ? out.target.set(0, 0.0, -0.36) : out.target.set(0, 0.235, -0.43);
  const dir = mobile ? new Vector3(0, 1.3, 0.75).normalize() : new Vector3(0, 0.36, 1).normalize();
  const fitW = mobile ? 1.78 : 1.62;
  // Tall enough to keep the neon sign above the monitors in frame, under the top bar.
  const fitH = mobile ? 1.1 : 0.94;
  const d = Math.max(fitW / 2 / th, fitH / 2 / tv) * distScale;
  const off = dir.multiplyScalar(d);
  off.applyAxisAngle(new Vector3(0, 1, 0), yaw);
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), off).normalize();
  off.applyAxisAngle(right, -pitch);
  out.pos.copy(target).add(off);
  out.up.set(0, 1, 0);
  return out;
}

/** Leaned in: the glass fills the 16:9 viewport box exactly (see lib/homography.screenBox). */
function focusPose(id: ScreenId, cam: PerspectiveCamera, vw: number, vh: number, out: Pose) {
  const slot = screenSlots[id];
  const mesh = slot.mesh;
  if (!mesh) return null;
  mesh.updateWorldMatrix(true, false);
  const c = mesh.getWorldPosition(out.target);
  const n = new Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
  out.up.set(0, 1, 0).transformDirection(mesh.matrixWorld);
  const box = screenBox(vw, vh, screenAspect[id]);
  const d = (slot.glassH * vh) / (box.h * 2 * Math.tan((cam.fov * DEG) / 2));
  out.pos.copy(c).addScaledVector(n, d);
  return out;
}

/**
 * Owns the camera (intro, parallax, lean-in, return) and, in the same frame,
 * projects every screen's glass to the DOM so the HTML stays glued to it.
 */
export function Director() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);

  const cur = useMemo(pose, []);
  const from = useMemo(pose, []);
  const want = useMemo(pose, []);
  const anim = useRef<{ kind: 'intro' | 'focus' | 'return'; t: number; dur: number; id: number } | null>(null);
  const par = useRef({ yaw: 0, pitch: 0 });
  const m4 = useMemo(() => new Matrix4(), []);
  const v = useMemo(() => new Vector3(), []);

  const snapshot = () => {
    from.pos.copy(camera.position);
    const fwd = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    from.target.copy(camera.position).addScaledVector(fwd, Math.max(0.3, cur.target.distanceTo(camera.position)));
    from.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  };

  // React to phase changes.
  useEffect(
    () =>
      useDesk.subscribe((s, prev) => {
        const rm = s.reducedMotion;
        if (s.phase === 'intro' && prev.phase === 'loading') {
          anim.current = { kind: 'intro', t: 0, dur: rm ? 0.01 : INTRO_SECONDS, id: s.transitionId };
        } else if (s.phase === 'overview' && prev.phase === 'intro') {
          // Skipped (or finished): settle quickly.
          snapshot();
          anim.current = { kind: 'return', t: 0, dur: rm ? 0.01 : 0.7, id: s.transitionId };
          SCREEN_IDS.forEach((id) => s.power[id] < 1 && s.setPower(id, 1));
        } else if (s.transitionId !== prev.transitionId) {
          snapshot();
          if (s.phase === 'focusing') anim.current = { kind: 'focus', t: 0, dur: rm ? 0.01 : FOCUS_SECONDS, id: s.transitionId };
          if (s.phase === 'returning') anim.current = { kind: 'return', t: 0, dur: rm ? 0.01 : RETURN_SECONDS, id: s.transitionId };
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = useDesk.getState();
    const a = anim.current;

    // Parallax only at the desk, never while leaning in.
    const parOn = (s.phase === 'overview' || s.phase === 'intro') && !s.mobile && !s.reducedMotion;
    par.current.yaw = damp(par.current.yaw, parOn ? -rig.pointer.x * 4 * DEG : 0, 3, dt);
    par.current.pitch = damp(par.current.pitch, parOn ? rig.pointer.y * 2.5 * DEG : 0, 3, dt);

    if (s.phase === 'loading') {
      overviewPose(camera, s.mobile, cur, 0.42, 0.1, 1.5);
    } else if (a?.kind === 'intro') {
      a.t += dt;
      const t = Math.min(1, a.t / a.dur);
      const e = easeOutQuint(t);
      overviewPose(camera, s.mobile, cur, 0.42 * (1 - e) + par.current.yaw, 0.1 * (1 - e) + par.current.pitch, 1.5 - 0.5 * e);
      // Screens power on one after another as the camera settles.
      SCREEN_IDS.forEach((id, i) => {
        const p = Math.min(1, Math.max(0, (t - 0.3 - i * 0.12) / 0.18));
        if (Math.abs(s.power[id] - p) > 0.01 || (p === 1 && s.power[id] !== 1)) s.setPower(id, p);
      });
      if (t >= 1) {
        anim.current = null;
        s.setPhase('overview');
      }
    } else if (a && (a.kind === 'focus' || a.kind === 'return')) {
      a.t += dt;
      const t = Math.min(1, a.t / a.dur);
      const e = easeInOutCubic(t);
      if (a.kind === 'focus' && s.focus) {
        focusPose(s.focus, camera, size.width, size.height, want);
        rig.focus = e;
      } else {
        overviewPose(camera, s.mobile, want, par.current.yaw, par.current.pitch);
        rig.focus = Math.min(rig.focus, 1 - e);
      }
      cur.pos.lerpVectors(from.pos, want.pos, e);
      cur.target.lerpVectors(from.target, want.target, e);
      cur.up.lerpVectors(from.up, want.up, e).normalize();
      if (t >= 1) {
        anim.current = null;
        if (a.kind === 'focus') s.setPhase('focused');
        else if (s.phase === 'returning') {
          s.setPhase('overview');
          useDesk.setState({ focus: null });
        }
      }
    } else if (s.phase === 'focused' && s.focus) {
      focusPose(s.focus, camera, size.width, size.height, cur);
      rig.focus = 1;
    } else {
      overviewPose(camera, s.mobile, cur, par.current.yaw, par.current.pitch);
      if (DEBUG_CAM) {
        cur.pos.set(DEBUG_CAM[0], DEBUG_CAM[1], DEBUG_CAM[2]);
        cur.target.set(DEBUG_CAM[3], DEBUG_CAM[4], DEBUG_CAM[5]);
      }
      rig.focus = 0;
    }

    camera.position.copy(cur.pos);
    camera.up.copy(cur.up);
    camera.lookAt(cur.target);
    camera.updateMatrixWorld();

    syncScreens(camera, size.width, size.height, s.phase === 'focused' && !s.mobile ? s.focus : null);
  });

  // ---- DOM sync ---------------------------------------------------------
  const corners: [number, number][] = [
    [-0.5, 0.5],
    [0.5, 0.5],
    [0.5, -0.5],
    [-0.5, -0.5],
  ];
  function syncScreens(cam: PerspectiveCamera, vw: number, vh: number, settled: ScreenId | null) {
    m4.copy(cam.matrixWorldInverse);
    for (const id of SCREEN_IDS) {
      const slot = screenSlots[id];
      const { mesh, el } = slot;
      if (!mesh || !el || slot.flat) continue;
      let css: string | null;
      if (settled === id) {
        const box = screenBox(vw, vh, screenAspect[id]);
        css = `translate(${box.x}px, ${box.y}px)`;
      } else {
        const quad: Pt[] = [];
        let behind = false;
        for (const [cx, cy] of corners) {
          v.set(cx * slot.glassW, cy * slot.glassH, 0).applyMatrix4(mesh.matrixWorld);
          if (v.clone().applyMatrix4(m4).z > -cam.near) behind = true;
          v.project(cam);
          quad.push([((v.x + 1) / 2) * vw, ((1 - v.y) / 2) * vh]);
        }
        css = behind ? null : rectToQuadMatrix3d(slot.layoutW, slot.layoutH, quad as [Pt, Pt, Pt, Pt]);
      }
      const next = css ?? 'hidden';
      if (next === slot.last) continue;
      slot.last = next;
      if (css) {
        el.style.transform = css;
        el.style.visibility = '';
      } else el.style.visibility = 'hidden';
    }
  }

  return null;
}
