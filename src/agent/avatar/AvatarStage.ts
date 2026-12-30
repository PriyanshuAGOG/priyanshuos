import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Euler,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { rgbSample } from '../../rgb/rgb';
import { LipSync, VISEME_SHAPES, type Viseme } from './lipsync';
import { Rig, type ArmTarget, type Side } from './rig';

export type Mood = 'idle' | 'listening' | 'thinking' | 'speaking';
export type Gesture = 'wave' | 'point' | 'think' | 'shrug' | 'nod' | 'thumbsup' | 'open' | 'laugh';
export type Framing = 'seated' | 'bust';

export interface AudioTap {
  volume: () => number;
  spectrum: () => Uint8Array;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const euler = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type ArmPose = { pos: [number, number, number]; pole: [number, number, number]; dir: [number, number, number]; palm: [number, number, number]; curl: number };

/** Hand positions are relative to the shoulder, in arm lengths; +x is away from the body. */
const ARM = {
  lap: { pos: [0.06, -0.66, 0.52], pole: [1, -0.25, -0.5], dir: [-0.4, -0.12, 0.9], palm: [0.05, -1, -0.1], curl: 0.3 },
  ledge: { pos: [0.34, -0.88, 0.06], pole: [0.7, 0, -1], dir: [0.45, -0.25, 0.85], palm: [0, -1, 0.1], curl: 0.22 },
  wave: { pos: [0.52, 0.34, 0.36], pole: [0.8, -1, -0.1], dir: [0.1, 1, 0.02], palm: [-0.05, 0, 1], curl: 0.06 },
  open: { pos: [0.3, -0.3, 0.55], pole: [0.8, -1, -0.2], dir: [0.45, 0.28, 0.85], palm: [-0.35, 0.9, 0.2], curl: 0.2 },
  beat: { pos: [0.08, -0.26, 0.58], pole: [1, -0.8, -0.1], dir: [-0.35, 0.45, 0.8], palm: [-0.85, 0.1, 0.1], curl: 0.42 },
  low: { pos: [0.24, -0.46, 0.58], pole: [1, -0.7, -0.2], dir: [0.15, 0.1, 1], palm: [-0.5, 0.8, 0.1], curl: 0.26 },
  pointIn: { pos: [0.55, 0.12, 0.56], pole: [0.6, -1, 0], dir: [0.8, 0.32, 0.45], palm: [-0.2, -0.6, 0.75], curl: 0.12 },
  chin: { pos: [-0.27, 0.06, 0.37], pole: [0.7, -1, 0.35], dir: [-0.35, 0.85, 0.15], palm: [-0.3, 0.1, -1], curl: 0.95 },
  prop: { pos: [-0.36, -0.36, 0.44], pole: [1, -0.6, 0.1], dir: [-1, 0.05, 0.2], palm: [0, -1, -0.1], curl: 0.3 },
  shrug: { pos: [0.48, -0.26, 0.42], pole: [0.4, -1, -0.3], dir: [0.8, 0.15, 0.5], palm: [0, 1, 0.15], curl: 0.16 },
  thumb: { pos: [0.16, -0.14, 0.6], pole: [0.9, -1, 0], dir: [-0.75, 0.1, 0.6], palm: [-0.6, 0, -0.75], curl: 1.45 },
} satisfies Record<string, ArmPose>;
type ArmName = keyof typeof ARM;

class ArmState {
  pos = V(0, 0, 0);
  vel = V(0, 0, 0);
  pole = V(0, 0, 0);
  dir = V(0, 0, 0);
  palm = V(0, 0, 0);
  curl = 0;
  want: ArmName;
  constructor(n: ArmName) {
    this.want = n;
    const p = ARM[n];
    this.pos.set(...p.pos);
    this.pole.set(...p.pole);
    this.dir.set(...p.dir);
    this.palm.set(...p.palm);
    this.curl = p.curl;
  }
  step(dt: number, offset: Vector3) {
    const p = ARM[this.want] as ArmPose;
    // A lightly under-damped spring gives hands weight: they arrive, overshoot a touch, settle.
    const k = 62;
    const c = 13;
    const target = V(...p.pos).add(offset);
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel.addScaledVector(target.clone().sub(this.pos), k * h).multiplyScalar(Math.exp(-c * h));
      this.pos.addScaledVector(this.vel, h);
    }
    const a = 1 - Math.exp(-9 * dt);
    this.pole.lerp(V(...p.pole), a);
    this.dir.lerp(V(...p.dir).normalize(), a);
    this.palm.lerp(V(...p.palm).normalize(), a);
    this.curl += (p.curl - this.curl) * a;
  }
  target(extraDir?: Vector3): ArmTarget {
    return { pos: this.pos, pole: this.pole, dir: extraDir ? this.dir.clone().add(extraDir) : this.dir, palm: this.palm, curl: this.curl };
  }
}

/** Face shapes the engine drives; pairs are expanded to Left/Right. */
const PAIRED = new Set(['mouthSmile', 'mouthFrown', 'mouthStretch', 'mouthUpperUp', 'mouthLowerDown', 'cheekSquint', 'eyeBlink', 'eyeWide', 'eyeSquint', 'browDown', 'browOuterUp']);

export class AvatarStage {
  readonly lips = new LipSync();
  mood: Mood = 'idle';
  /** Live audio of the voice session; null while he only mimes. */
  audio: AudioTap | null = null;
  reducedMotion = false;
  /** Pointer in this canvas' own space, -1..1 around his face; drives his eyes. */
  look = { x: 0, y: 0 };

  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(20, 1, 0.1, 20);
  private rims: DirectionalLight[] = [];
  private rig: Rig | null = null;
  private body = new Group();
  private raf = 0;
  private last = 0;
  private t = 0;
  private framing: Framing = 'seated';
  private frame = { y: 0.255, h: 1.28, x: 0 };
  private arms: Record<Side, ArmState> = { Left: new ArmState('lap'), Right: new ArmState('ledge') };
  private gest: { name: Gesture; until: number; start: number } | null = null;
  private beatAt = 0;
  private blink = { at: 1.5, t: -1 };
  private gaze = { x: 0, y: 0, sx: 0, sy: 0, next: 0, ax: 0, ay: 0 };
  private head = { x: 0, y: 0, z: 0 };
  private shapeW = new Map<string, number>();
  private emphasis = 0;
  private prevEnergy = 0;
  private minStep: number;
  private visible = true;
  private size = { w: 0, h: 0 };
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, opts: { lowPower: boolean }) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.75 : 2));
    this.renderer.shadowMap.enabled = !opts.lowPower;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.minStep = opts.lowPower ? 1 / 32 : 1 / 65;

    const pm = new PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pm.dispose();

    const key = new DirectionalLight('#ffe9d2', 2.9);
    key.position.set(-1.3, 1.9, 2.4);
    key.target.position.set(0, 0.45, 0.05);
    key.castShadow = !opts.lowPower;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -0.75;
    key.shadow.camera.right = key.shadow.camera.top = 0.75;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 6;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.006;
    key.shadow.radius = 5;
    this.scene.add(key, key.target, new HemisphereLight('#c9d6ff', '#3a2a22', 0.55));
    // Two rims pick up the desk's own RGB, so he sits in the same light as the room.
    for (const x of [-2.2, 2.2]) {
      const r = new DirectionalLight('#ffffff', 2.4);
      r.position.set(x, 1.1, -1.7);
      this.rims.push(r);
      this.scene.add(r);
    }
    const seat = new Mesh(new PlaneGeometry(1.6, 0.6), new ShadowMaterial({ opacity: 0.5 }));
    seat.rotation.x = -Math.PI / 2;
    seat.position.z = -0.12;
    seat.receiveShadow = true;
    this.scene.add(seat, this.body);
  }

  async load(url: string) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    if (this.disposed) return;
    const root = gltf.scene;
    root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      const mat = m.material as MeshStandardMaterial;
      const glass = mat.transparent || mat.opacity < 1;
      m.castShadow = !glass;
      m.receiveShadow = !glass;
      m.material = finish(mat);
    });
    this.body.add(root);
    this.rig = new Rig(root);
    // Avatars from other sources vary in height: normalise so framing always works.
    const s = 0.4925 / Math.max(0.2, this.rig.headHeight);
    this.body.scale.setScalar(s);
    this.pose(0.016);
  }

  get ready() {
    return !!this.rig;
  }

  setFraming(f: Framing, instant = false) {
    this.framing = f;
    if (instant) Object.assign(this.frame, FRAMES[f]);
  }

  gesture(name: Gesture, seconds?: number) {
    const d = seconds ?? { wave: 2.3, point: 2.6, think: 3.2, shrug: 1.7, nod: 1.1, thumbsup: 2.0, open: 1.6, laugh: 2.2 }[name];
    this.gest = { name, start: this.t, until: this.t + d };
  }

  setVisible(v: boolean) {
    this.visible = v;
  }

  start() {
    const loop = (ms: number) => {
      this.raf = requestAnimationFrame(loop);
      const now = ms / 1000;
      const dt = now - this.last;
      if (dt < this.minStep) return;
      this.last = now;
      if (!this.visible || !this.rig || document.hidden) return;
      this.pose(Math.min(dt, 0.1));
      this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Deterministic stepping for tests and still renders. */
  advance(seconds: number, step = 1 / 60) {
    for (let t = 0; t < seconds; t += step) this.pose(step);
    this.render();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }

  private render() {
    const c = this.renderer.domElement;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (!w || !h) return;
    if (w !== this.size.w || h !== this.size.h) {
      this.size = { w, h };
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
    }
    const f = this.frame;
    const d = f.h / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    this.camera.position.set(f.x, f.y + 0.1, d);
    this.camera.lookAt(f.x, f.y, 0);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------------ one frame of life
  private pose(dt: number) {
    const rig = this.rig!;
    this.t += dt;
    const t = this.t;
    const rm = this.reducedMotion ? 0.25 : 1;
    const want = FRAMES[this.framing];
    this.frame.y = damp(this.frame.y, want.y, 6, dt);
    this.frame.h = damp(this.frame.h, want.h, 6, dt);

    // ---- speech
    const speaking = this.mood === 'speaking';
    const vol = this.audio ? this.audio.volume() : null;
    const m = this.lips.sample(performance.now(), vol, this.audio && speaking ? this.audio.spectrum() : null, dt);
    const energy = this.lips.energy;
    const rise = Math.max(0, energy - this.prevEnergy);
    this.prevEnergy = energy;
    this.emphasis = Math.max(damp(this.emphasis, 0, 3.2, dt), Math.min(1, rise * 5));

    if (this.gest && t > this.gest.until) this.gest = null;
    const g = this.gest?.name;
    const gt = this.gest ? t - this.gest.start : 0;

    // ---- which pose each hand is after
    let L: ArmName = 'lap';
    let R: ArmName = 'ledge';
    if (speaking) {
      if (t > this.beatAt) {
        this.beatAt = t + rand(1.1, 2.4);
        const picks: [ArmName, ArmName][] = [['lap', 'open'], ['lap', 'beat'], ['low', 'open'], ['open', 'low'], ['beat', 'ledge'], ['open', 'open'], ['lap', 'low'], ['lap', 'ledge']];
        [this.arms.Left.want, this.arms.Right.want] = picks[Math.floor(Math.random() * picks.length)];
      }
      L = this.arms.Left.want;
      R = this.arms.Right.want;
    } else if (this.mood === 'thinking') {
      L = 'prop';
      R = 'chin';
    }
    if (g === 'wave') [L, R] = ['lap', 'wave'];
    if (g === 'point') [L, R] = [speaking ? 'lap' : 'ledge', 'pointIn'];
    if (g === 'think') [L, R] = ['prop', 'chin'];
    if (g === 'shrug') [L, R] = ['shrug', 'shrug'];
    if (g === 'open') [L, R] = ['open', 'open'];
    if (g === 'thumbsup') [L, R] = ['lap', 'thumb'];
    this.arms.Left.want = L;
    this.arms.Right.want = R;

    // ---- body: breath, sway, lean
    const breath = Math.sin(t * 1.55) * rm;
    const sway = (Math.sin(t * 0.43) + 0.5 * Math.sin(t * 0.97 + 1.3)) * rm;
    const lean = this.mood === 'listening' ? 0.075 : speaking ? 0.03 : 0;
    this.leanS = damp(this.leanS, lean, 3, dt);
    const laugh = g === 'laugh' ? Math.sin(gt * 22) * 0.02 * Math.max(0, 1 - gt / 2.2) : 0;
    const hips = V(sway * 0.004, 0.083, -0.075);
    rig.begin();
    rig.set('Hips', euler(-0.07, sway * 0.02, sway * 0.012));
    rig.turn('Spine', euler(0.05 + this.leanS * 0.6, sway * 0.015, -sway * 0.014));
    rig.turn('Spine1', euler(0.02 + this.leanS * 0.4 - breath * 0.008 + laugh, 0, -sway * 0.01));
    rig.turn('Spine2', euler(-breath * 0.012, this.head.y * 0.16, 0));
    const shrug = g === 'shrug' ? Math.sin(Math.min(1, gt / 0.35) * Math.PI * 0.5) * (gt > 1.2 ? Math.max(0, 1 - (gt - 1.2) / 0.4) : 1) : 0;
    this.shrugS = damp(this.shrugS, shrug, 14, dt);
    const lift = breath * 0.012 + this.shrugS * 0.22;
    rig.turn('LeftShoulder', euler(0, 0, lift));
    rig.turn('RightShoulder', euler(0, 0, -lift));

    // ---- eyes and head: eyes jump first, the head follows
    const G = this.gaze;
    if (t > G.next) {
      const wander = this.mood === 'listening' ? 0.05 : speaking ? 0.16 : 0.22;
      const away = speaking && Math.random() < 0.28;
      G.sx = away ? rand(-0.55, 0.55) : rand(-wander, wander);
      G.sy = away ? rand(0.05, 0.35) : rand(-wander * 0.5, wander * 0.5);
      G.next = t + (away ? rand(0.5, 1.1) : rand(0.9, 3.2));
      if (Math.abs(G.sx) > 0.3 && this.blink.t < 0) this.blink.at = t;
    }
    let tx = this.look.x + G.sx;
    let ty = this.look.y + G.sy;
    if (this.mood === 'thinking' || g === 'think') {
      tx = -0.55 + G.sx * 0.4;
      ty = 0.55;
    }
    if (g === 'point') {
      tx = -0.95;
      ty = 0.3;
    }
    if (g === 'wave' && gt < 1.8) {
      tx *= 0.3;
      ty *= 0.3;
    }
    tx = Math.max(-1, Math.min(1, tx));
    ty = Math.max(-0.8, Math.min(0.8, ty));
    G.x = damp(G.x, tx, 24, dt);
    G.y = damp(G.y, ty, 24, dt);
    const nod = g === 'nod' ? Math.sin(gt * 11) * 0.11 * Math.max(0, 1 - gt / 1.1) : 0;
    const talkNod = this.emphasis * 0.055 * rm + (speaking ? Math.sin(t * 2.1) * 0.012 : 0);
    const listenNod = this.mood === 'listening' ? Math.max(0, Math.sin(t * 0.9)) ** 24 * 0.09 : 0;
    this.head.y = damp(this.head.y, tx * 0.5, 4.5, dt);
    this.head.x = damp(this.head.x, -ty * 0.26 + (g === 'laugh' ? -0.12 : 0), 4.5, dt);
    const tilt = this.mood === 'listening' ? 0.09 : g === 'shrug' ? 0.13 : g === 'think' || this.mood === 'thinking' ? -0.09 : speaking ? Math.sin(t * 0.8) * 0.045 : Math.sin(t * 0.31) * 0.03;
    this.head.z = damp(this.head.z, tilt * rm, 3.4, dt);
    const hx = this.head.x + nod + talkNod + listenNod + laugh * 2;
    rig.turn('Neck', euler(hx * 0.35 + 0.02 - this.leanS * 0.5, this.head.y * 0.32, this.head.z * 0.4));
    rig.turn('Head', euler(hx * 0.65 - this.leanS * 0.5, this.head.y * 0.52, this.head.z * 0.6));
    // Eyes make up the difference between where the head points and where he is looking.
    const ex = Math.max(-0.5, Math.min(0.5, G.x * 0.62 - this.head.y * 0.72));
    const ey = Math.max(-0.35, Math.min(0.35, -G.y * 0.36 - this.head.x * 0.7));
    if (rig.has('LeftEye')) {
      rig.turn('LeftEye', euler(ey, ex, 0));
      rig.turn('RightEye', euler(ey, ex, 0));
    } else {
      const o = (v: number) => Math.max(0, Math.min(1, v * 2));
      this.put('eyeLookOutLeft', o(ex)), this.put('eyeLookInRight', o(ex));
      this.put('eyeLookInLeft', o(-ex)), this.put('eyeLookOutRight', o(-ex));
      for (const s of ['Left', 'Right']) this.put('eyeLookDown' + s, o(ey)), this.put('eyeLookUp' + s, o(-ey));
    }

    // ---- arms
    const beatY = speaking ? this.emphasis * 0.06 + Math.sin(t * 3.1) * 0.012 : 0;
    this.arms.Left.step(dt, V(0, L === 'lap' ? breath * 0.004 : -beatY, 0));
    this.arms.Right.step(dt, V(g === 'wave' ? Math.sin(gt * 9.5) * 0.055 : 0, R === 'ledge' ? breath * 0.004 : -beatY, 0));
    rig.arm('Left', this.arms.Left.target());
    rig.arm('Right', this.arms.Right.target(g === 'wave' ? V(Math.sin(gt * 9.5 - 0.5) * 0.42, 0, 0) : undefined));
    if (g === 'point') {
      // Index straight, the rest folded.
      const hand = rig.delta('RightHand');
      for (const n of ['Index1', 'Index2', 'Index3']) rig.set('RightHand' + n, hand);
      const d = V(-this.arms.Right.dir.x, this.arms.Right.dir.y, this.arms.Right.dir.z).normalize();
      const p = V(-this.arms.Right.palm.x, this.arms.Right.palm.y, this.arms.Right.palm.z).normalize();
      const axis = d.cross(p).normalize();
      for (const n of ['Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) rig.set(`RightHand${n}${k}`, new Quaternion().setFromAxisAngle(axis, 1.15 * k).multiply(hand));
    }

    // ---- legs hang off the ledge and swing a little
    const sw = Math.sin(t * 1.25) * 0.13 * rm;
    const sw2 = Math.sin(t * 1.25 + 2.4) * 0.1 * rm;
    rig.leg('Left', V(0.1, -0.03, 1), V(0.03, -1, 0.05 + sw), 0.16 - sw * 0.7);
    rig.leg('Right', V(0.07, -0.05, 1), V(-0.05, -1, 0.02 + sw2), 0.2 - sw2 * 0.7);
    rig.commit(hips.multiplyScalar(1 / this.body.scale.x));

    this.express(dt, m, g, gt);
    const c = RIM;
    this.rims.forEach((r, i) => {
      rgbSample('desk', i ? 0.75 : -0.75, c);
      r.color.lerp(c.addScalar(0.12), 0.12);
    });
  }
  private leanS = 0;
  private shrugS = 0;

  private put(name: string, v: number) {
    this.rig!.morph(name, v);
  }

  private express(dt: number, m: { v: Viseme; next: Viseme; mix: number; open: number }, g: Gesture | undefined, gt: number) {
    const rig = this.rig!;
    const want = new Map<string, number>();
    const add = (k: string, v: number) => want.set(k, (want.get(k) ?? 0) + v);

    // Resting expression per mood
    const speaking = this.mood === 'speaking';
    add('mouthSmile', g === 'wave' || g === 'thumbsup' ? 0.72 : g === 'laugh' ? 0.95 : speaking ? 0.16 : this.mood === 'listening' ? 0.3 : this.mood === 'thinking' ? 0.02 : 0.24);
    add('cheekSquint', g === 'wave' || g === 'laugh' ? 0.6 : 0.12);
    add('eyeSquint', g === 'laugh' ? 0.8 : g === 'wave' ? 0.32 : 0.06);
    if (this.mood === 'listening') add('browInnerUp', 0.28), add('eyeWide', 0.12), add('browOuterUp', 0.18);
    if (this.mood === 'thinking' || g === 'think') add('browDown', 0.42), add('mouthPucker', 0.16), add('eyeSquint', 0.22);
    if (g === 'shrug') add('browInnerUp', 0.7), add('browOuterUp', 0.5), add('mouthFrown', 0.55), add('mouthShrugUpper', 0.3);
    if (g === 'laugh') add('jawOpen', 0.3 + 0.12 * Math.sin(gt * 22));
    if (g === 'wave') add('browOuterUp', 0.4), add('browInnerUp', 0.3);
    if (speaking) add('browInnerUp', this.emphasis * 0.55), add('browOuterUp', this.emphasis * 0.5);

    // Mouth
    const visemes = rig.morphs.has('viseme_aa');
    if (visemes) {
      add('viseme_' + m.v, m.open * (1 - m.mix * 0.5));
      if (m.next !== m.v) add('viseme_' + m.next, m.open * m.mix * 0.5);
    } else {
      const mixIn = (v: Viseme, w: number) => {
        for (const [k, s] of Object.entries(VISEME_SHAPES[v])) add(k, s * w);
      };
      mixIn(m.v, m.open * (1 - m.mix * 0.5));
      if (m.next !== m.v) mixIn(m.next, m.open * m.mix * 0.5);
    }

    // Blink: fast down, slower up, sometimes twice.
    const B = this.blink;
    if (B.t < 0 && this.t >= B.at) B.t = 0;
    let lid = 0;
    if (B.t >= 0) {
      B.t += dt;
      lid = B.t < 0.07 ? B.t / 0.07 : B.t < 0.1 ? 1 : Math.max(0, 1 - (B.t - 0.1) / 0.14);
      if (B.t > 0.24) {
        B.t = -1;
        B.at = this.t + (Math.random() < 0.16 ? 0.12 : rand(2.2, 5.6));
      }
    }

    for (const k of want.keys()) if (!this.shapeW.has(k)) this.shapeW.set(k, 0);
    for (const [k, cur] of this.shapeW) {
      const mouth = /^(jaw|mouth|viseme|tongue)/.test(k);
      const target = Math.min(1, want.get(k) ?? 0);
      const v = damp(cur, target, mouth ? (speaking ? 26 : 12) : 9, dt);
      this.shapeW.set(k, v);
      this.write(k, v);
    }
    this.write('eyeBlink', lid);
  }

  private write(k: string, v: number) {
    if (PAIRED.has(k)) {
      this.put(k + 'Left', v);
      // A slightly lopsided smile reads as a person, not a mask.
      this.put(k + 'Right', k === 'mouthSmile' ? v * 0.82 : v);
    } else this.put(k, v);
  }
}

const RIM = new Color();

/** Visible slice of the world, in metres: centre height and total height. The ledge is y = 0. */
const FRAMES: Record<Framing, { y: number; h: number }> = {
  seated: { y: 0.255, h: 1.28 },
  bust: { y: 0.645, h: 0.52 },
};

/** Upgrade the exported materials to what each surface needs. Unknown materials pass through. */
function finish(m: MeshStandardMaterial): MeshStandardMaterial {
  const p = new MeshPhysicalMaterial();
  MeshStandardMaterial.prototype.copy.call(p, m);
  (p as unknown as { defines: object }).defines = { STANDARD: '', PHYSICAL: '' };
  switch (m.name) {
    case 'Skin':
      p.roughness = 0.5;
      p.sheen = 0.55;
      p.sheenRoughness = 0.5;
      p.sheenColor = new Color(0.55, 0.16, 0.08);
      p.specularIntensity = 0.55;
      return p;
    case 'Hair':
      p.roughness = 0.52;
      p.specularIntensity = 0.6;
      p.sheen = 0.35;
      p.sheenRoughness = 0.35;
      p.sheenColor = new Color(0.10, 0.09, 0.12);
      return p;
    case 'Cloth':
    case 'Shirt':
      p.roughness = 0.88;
      p.sheen = m.name === 'Cloth' ? 0.5 : 0.2;
      p.sheenRoughness = 0.6;
      p.sheenColor = new Color(0.12, 0.12, 0.14);
      return p;
    case 'Eye':
      p.roughness = 0.35;
      p.clearcoat = 1;
      p.clearcoatRoughness = 0.03;
      return p;
    case 'Lens':
      p.transparent = true;
      p.opacity = 0.1;
      p.depthWrite = false;
      p.roughness = 0.04;
      p.envMapIntensity = 2.2;
      return p;
    default:
      return m;
  }
}
