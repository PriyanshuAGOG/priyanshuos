import { Bone, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';

/**
 * A skeleton driver that works in character space (metres, Y up, facing +Z)
 * instead of bone-local angles. Any humanoid with Mixamo bone names behaves the
 * same: the bundled sculpt today, a photoreal scan tomorrow.
 *
 * Every bone has a "delta": the world rotation that carries it from its rest
 * orientation to where it should be now. Bones nobody touches follow their parent.
 */
export type Side = 'Left' | 'Right';

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const basis = new Matrix4();

/** Orthonormal frame with x along `d` and z as close to `n` as possible. */
function frame(d: Vector3, n: Vector3, out: Quaternion) {
  const x = d.clone().normalize();
  const y = n.clone().cross(x);
  if (y.lengthSq() < 1e-8) y.set(0, 1, 0).cross(x);
  y.normalize();
  const z = x.clone().cross(y);
  return out.setFromRotationMatrix(basis.makeBasis(x, y, z));
}

interface Joint {
  bone: Bone;
  parent: Joint | null;
  restQ: Quaternion;
  restP: Vector3;
  delta: Quaternion;
  set: boolean;
}

export interface ArmTarget {
  /** Hand position in chest space: relative to the shoulder, in arm lengths. +x is outwards. */
  pos: Vector3;
  /** Where the elbow points (chest space, +x outwards). */
  pole: Vector3;
  /** Direction the fingers point, and the direction the palm faces (chest space, +x outwards). */
  dir: Vector3;
  palm: Vector3;
  curl: number;
}

export class Rig {
  joints = new Map<string, Joint>();
  order: Joint[] = [];
  morphs = new Map<string, { mesh: Mesh; index: number }[]>();
  root: Object3D;
  private armLen: Record<Side, [number, number]> = { Left: [1, 1], Right: [1, 1] };
  private legLen: Record<Side, [number, number]> = { Left: [1, 1], Right: [1, 1] };
  private palmRest: Record<Side, Vector3> = { Left: new Vector3(), Right: new Vector3() };
  private handDir: Record<Side, Vector3> = { Left: new Vector3(), Right: new Vector3() };
  private hipsRest = new Vector3();
  private rootInv = new Matrix4();

  constructor(root: Object3D) {
    this.root = root;
    root.updateWorldMatrix(true, true);
    this.rootInv.copy(root.matrixWorld).invert();
    const m = new Matrix4();
    const s = new Vector3();
    root.traverse((o) => {
      if ((o as Bone).isBone) {
        const name = o.name.replace(/^mixamorig:?/i, '');
        if (this.joints.has(name)) return;
        let p = o.parent;
        while (p && !(p as Bone).isBone) p = p.parent;
        const j: Joint = {
          bone: o as Bone,
          parent: p ? this.joints.get(p.name.replace(/^mixamorig:?/i, '')) ?? null : null,
          restQ: new Quaternion(),
          restP: new Vector3(),
          delta: new Quaternion(),
          set: false,
        };
        m.multiplyMatrices(this.rootInv, o.matrixWorld).decompose(j.restP, j.restQ, s);
        this.joints.set(name, j);
        this.order.push(j);
      }
      const mesh = o as Mesh;
      if (mesh.isMesh && mesh.morphTargetDictionary) {
        for (const [k, index] of Object.entries(mesh.morphTargetDictionary)) {
          // Accept both spellings in the wild: eyeBlinkLeft and eyeBlink_L.
          const key = k.replace(/_L$/, 'Left').replace(/_R$/, 'Right');
          const list = this.morphs.get(key) ?? [];
          list.push({ mesh, index });
          this.morphs.set(key, list);
        }
      }
    });
    for (const side of ['Left', 'Right'] as Side[]) {
      const p = (n: string) => this.joints.get(side + n)?.restP;
      const [a, f, h] = [p('Arm'), p('ForeArm'), p('Hand')];
      if (a && f && h) this.armLen[side] = [a.distanceTo(f), f.distanceTo(h)];
      const [u, l, t] = [p('UpLeg'), p('Leg'), p('Foot')];
      if (u && l && t) this.legLen[side] = [u.distanceTo(l), l.distanceTo(t)];
      const [mid, idx, pky] = [p('HandMiddle1'), p('HandIndex1'), p('HandPinky1')];
      if (h && mid && idx && pky) {
        const d = mid.clone().sub(h).normalize();
        const across = idx.clone().sub(pky).normalize();
        this.handDir[side].copy(d);
        this.palmRest[side].copy(side === 'Left' ? d.clone().cross(across) : across.clone().cross(d)).normalize();
      } else if (f && h) {
        this.handDir[side].copy(h).sub(f).normalize();
        this.palmRest[side].set(0, -1, 0);
      }
    }
    this.hipsRest.copy(this.joints.get('Hips')?.restP ?? new Vector3());
  }

  has(name: string) {
    return this.joints.has(name);
  }

  /** Height of the crown above the hips, used to frame any avatar the same way. */
  get headHeight() {
    return (this.joints.get('Head')?.restP.y ?? 1.5) - this.hipsRest.y;
  }

  begin() {
    for (const j of this.order) j.set = false;
  }

  /** Set a bone's delta outright (character space). */
  set(name: string, q: Quaternion) {
    const j = this.joints.get(name);
    if (!j) return;
    j.delta.copy(q);
    j.set = true;
  }

  delta(name: string): Quaternion {
    const j = this.joints.get(name);
    if (!j) return new Quaternion();
    if (j.set) return j.delta;
    return j.parent ? this.deltaOf(j.parent) : new Quaternion();
  }
  private deltaOf(j: Joint): Quaternion {
    return j.set ? j.delta : j.parent ? this.deltaOf(j.parent) : new Quaternion();
  }

  /** Rotate a bone relative to its parent's current delta. */
  turn(name: string, q: Quaternion) {
    const j = this.joints.get(name);
    if (!j) return;
    const p = j.parent ? this.deltaOf(j.parent) : new Quaternion();
    this.set(name, p.clone().multiply(q));
  }

  /** Current character-space position of a joint, walking up the posed chain. */
  posOf(name: string, hips: Vector3): Vector3 {
    const chain: Joint[] = [];
    for (let j = this.joints.get(name) ?? null; j; j = j.parent) chain.unshift(j);
    if (!chain.length) return new Vector3();
    const out = hips.clone();
    for (let i = 1; i < chain.length; i++) out.add(chain[i].restP.clone().sub(chain[i - 1].restP).applyQuaternion(this.deltaOf(chain[i - 1])));
    return out;
  }

  /** Two-bone solve: returns the directions of the upper and lower segments. */
  private ik(target: Vector3, pole: Vector3, a: number, b: number): [Vector3, Vector3] {
    const len = Math.min(Math.max(target.length(), Math.abs(a - b) + 1e-3), (a + b) * 0.998);
    const d = target.clone().normalize();
    const k = pole.clone().addScaledVector(d, -pole.dot(d));
    if (k.lengthSq() < 1e-8) k.set(0, -1, 0).addScaledVector(d, d.y);
    k.normalize();
    const c = Math.min(1, Math.max(-1, (a * a + len * len - b * b) / (2 * a * len)));
    const elbow = d.clone().multiplyScalar(a * c).addScaledVector(k, a * Math.sqrt(1 - c * c));
    return [elbow.clone().normalize(), d.multiplyScalar(len).sub(elbow).normalize()];
  }

  private limb(side: Side, names: [string, string, string], rest: [Vector3, Vector3], u: Vector3, f: Vector3, bendTo: Vector3) {
    const q = new Quaternion();
    const r = new Quaternion();
    const h = u.clone().cross(f);
    if (h.lengthSq() < 1e-6) h.copy(u).cross(bendTo);
    h.normalize();
    const restHinge = rest[0].clone().cross(bendTo).normalize();
    this.set(side + names[0], frame(u, h, q).multiply(frame(rest[0], restHinge, r).invert()));
    const restHinge2 = rest[1].clone().cross(bendTo).normalize();
    const D = frame(f, h, new Quaternion()).multiply(frame(rest[1], restHinge2, r).invert());
    this.set(side + names[1], D);
    return D;
  }

  arm(side: Side, t: ArmTarget) {
    const sg = side === 'Left' ? 1 : -1;
    const A = this.joints.get(side + 'Arm');
    const F = this.joints.get(side + 'ForeArm');
    const H = this.joints.get(side + 'Hand');
    if (!A || !F || !H) return;
    const [a, b] = this.armLen[side];
    const chest = this.delta('Spine2');
    const toChar = (v: Vector3) => new Vector3(v.x * sg, v.y, v.z).applyQuaternion(chest);
    const [u, f] = this.ik(toChar(t.pos).multiplyScalar(a + b), toChar(t.pole), a, b);
    const rest: [Vector3, Vector3] = [F.restP.clone().sub(A.restP).normalize(), H.restP.clone().sub(F.restP).normalize()];
    const D = this.limb(side, ['Arm', 'ForeArm', 'Hand'], rest, u, f, Z);
    const hand = frame(toChar(t.dir), toChar(t.palm), new Quaternion()).multiply(frame(this.handDir[side], this.palmRest[side], new Quaternion()).invert());
    this.set(side + 'Hand', hand);
    // Share the wrist's twist with the forearm so the skin doesn't pinch.
    const rel = hand.clone().multiply(D.clone().invert());
    const p = f.x * rel.x + f.y * rel.y + f.z * rel.z;
    const tw = new Quaternion(f.x * p, f.y * p, f.z * p, rel.w).normalize();
    if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
    this.set(side + 'ForeArm', new Quaternion().slerp(tw, 0.55).multiply(D));
    // Fingers curl towards the palm.
    const axis = this.handDir[side].clone().cross(this.palmRest[side]).normalize();
    for (const [i, n] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
      let total = 0;
      for (let k = 1; k <= 3; k++) {
        total += t.curl * (0.85 + i * 0.1) * (k === 1 ? 0.8 : 1);
        this.set(`${side}Hand${n}${k}`, hand.clone().multiply(new Quaternion().setFromAxisAngle(axis, total)));
      }
    }
    const thumb = new Quaternion().setFromAxisAngle(this.handDir[side], -sg * Math.min(0.5, t.curl * 0.35));
    this.set(`${side}HandThumb1`, hand.clone().multiply(thumb));
  }

  leg(side: Side, thigh: Vector3, shin: Vector3, footPitch: number) {
    const sg = side === 'Left' ? 1 : -1;
    const U = this.joints.get(side + 'UpLeg');
    const L = this.joints.get(side + 'Leg');
    const F = this.joints.get(side + 'Foot');
    if (!U || !L || !F) return;
    const u = new Vector3(thigh.x * sg, thigh.y, thigh.z).normalize();
    const f = new Vector3(shin.x * sg, shin.y, shin.z).normalize();
    const rest: [Vector3, Vector3] = [L.restP.clone().sub(U.restP).normalize(), F.restP.clone().sub(L.restP).normalize()];
    this.limb(side, ['UpLeg', 'Leg', 'Foot'], rest, u, f, new Vector3(0, 0, -1));
    this.set(side + 'Foot', new Quaternion().setFromAxisAngle(X, footPitch));
  }

  /** Write every bone. `hips` is the character-space position of the pelvis. */
  commit(hips: Vector3) {
    const world = new Map<Joint, Quaternion>();
    for (const j of this.order) {
      const w = this.deltaOf(j).clone().multiply(j.restQ);
      world.set(j, w);
      if (j.parent) j.bone.quaternion.copy(world.get(j.parent)!).invert().multiply(w);
      else {
        // The root bone's parent chain is static: express the target in it.
        const pq = j.bone.parent!.getWorldQuaternion(new Quaternion());
        const rq = this.root.getWorldQuaternion(new Quaternion());
        j.bone.quaternion.copy(pq.invert().multiply(rq).multiply(w));
        const target = this.root.localToWorld(hips.clone());
        j.bone.position.copy(j.bone.parent!.worldToLocal(target));
      }
    }
  }

  morph(name: string, v: number) {
    const list = this.morphs.get(name);
    if (!list) return false;
    for (const { mesh, index } of list) mesh.morphTargetInfluences![index] = v;
    return true;
  }
}
