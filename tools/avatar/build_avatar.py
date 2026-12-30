"""
Builds public/avatar/priyanshu.glb from sculpt.py.

    pip install bpy numpy scipy scikit-image
    python tools/avatar/build_avatar.py out.glb

The result follows the conventions photoreal avatar services export, so a scanned
likeness can replace it file-for-file: Mixamo bone names, ARKit face shapes, metres, Y up.
"""
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import bpy
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree

import sculpt as S
from sculpt import sstep

T0 = time.time()
MY = S.MOUTH_Y
GROUND = S.body_to_world([0, 0, 0])[1]
B = S.body_to_world


def out(v):
    """Sculpt centimetres → Blender metres (Z up), feet on the ground."""
    v = np.asarray(v, float)
    return np.stack([v[..., 0], -v[..., 2], v[..., 1] - GROUND], -1) / 100


# ---------------------------------------------------------------- skeleton
J = {}
J["Hips"] = (None, B([0, 71.5, -0.4]), B([0, 78, -0.6]))
J["Spine"] = ("Hips", B([0, 78, -0.6]), B([0, 88, -0.8]))
J["Spine1"] = ("Spine", B([0, 88, -0.8]), B([0, 98.5, -1.2]))
J["Spine2"] = ("Spine1", B([0, 98.5, -1.2]), B([0, 112, -2.2]))
J["Neck"] = ("Spine2", np.array([0, 114.6, -2.4]), np.array([0, 121.0, -1.6]))
J["Head"] = ("Neck", np.array([0, 121.0, -1.6]), np.array([0, 147.0, -1.0]))
for side, sg in (("Left", 1), ("Right", -1)):
    mx = np.array([sg, 1, 1])
    J[side + "Eye"] = ("Head", S.EYE * mx, (S.EYE + [0, 0, 3]) * mx)
    J[side + "Shoulder"] = ("Spine2", B(np.array([2.5, 110.8, -1.2])) * mx, B(S.SHOULDER) * mx)
    J[side + "Arm"] = (side + "Shoulder", B(S.SHOULDER) * mx, B(S.ELBOW) * mx)
    J[side + "ForeArm"] = (side + "Arm", B(S.ELBOW) * mx, B(S.WRIST) * mx)
    J[side + "Hand"] = (side + "ForeArm", B(S.WRIST) * mx, B(S.hand_to_world([6.8, 0, 0.4])) * mx)
    for f, n in zip(S.FINGERS, S.FINGER_NAMES):
        pts = B(S.hand_to_world(np.array(f["p"]))) * mx
        for i in range(3):
            par = f"{side}Hand" if i == 0 else f"{side}Hand{n}{i}"
            J[f"{side}Hand{n}{i + 1}"] = (par, pts[i], pts[i + 1])
    J[side + "UpLeg"] = ("Hips", B(S.HIP) * mx, B(S.KNEE) * mx)
    J[side + "Leg"] = (side + "UpLeg", B(S.KNEE) * mx, B(S.ANKLE) * mx)
    J[side + "Foot"] = (side + "Leg", B(S.ANKLE) * mx, B(S.ANKLE + [0.8, -5.2, 8.0]) * mx)
    J[side + "ToeBase"] = (side + "Foot", B(S.ANKLE + [0.8, -5.2, 8.0]) * mx, B(S.ANKLE + [1.4, -5.6, 14.0]) * mx)

RADIUS = {"Hips": 10, "Spine": 10.5, "Spine1": 11, "Spine2": 11.5, "Neck": 4.2, "Head": 8, "Shoulder": 5.5, "Arm": 4.2, "ForeArm": 3.4, "Hand": 2.6, "UpLeg": 6.2, "Leg": 4.4, "Foot": 3.4, "ToeBase": 3.2}


def radius(b):
    for k in ("UpLeg", "Leg", "ToeBase", "Foot", "ForeArm", "Shoulder"):
        if b.endswith(k):
            return RADIUS[k]
    if "Hand" in b and b[-1].isdigit():
        return 0.8
    for k in ("Hand", "Arm"):
        if b.endswith(k):
            return RADIUS[k]
    return RADIUS[b]


def weights(v, tris, bones, smooth=5, power=5.0):
    D = []
    for b in bones:
        _, a, c = J[b]
        ab = c - a
        t = np.clip((v - a) @ ab / (ab @ ab), 0, 1)
        D.append(np.linalg.norm(v - a - t[:, None] * ab, axis=1) / radius(b))
        # never let one side pull the other
        if b.startswith("Left"):
            D[-1] = np.where(v[:, 0] < -1.0, 50, D[-1])
        if b.startswith("Right"):
            D[-1] = np.where(v[:, 0] > 1.0, 50, D[-1])
    W = 1.0 / (np.stack(D, 1) + 0.05) ** power
    W /= W.sum(1, keepdims=True)
    if smooth:
        n = len(v)
        i = np.concatenate([tris[:, 0], tris[:, 1], tris[:, 2], tris[:, 1], tris[:, 2], tris[:, 0]])
        j = np.concatenate([tris[:, 1], tris[:, 2], tris[:, 0], tris[:, 0], tris[:, 1], tris[:, 2]])
        A = coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr()
        A.data[:] = 1
        A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        for _ in range(smooth):
            W = 0.5 * W + 0.5 * (A @ W)
    top = np.argsort(-W, 1)[:, :4]
    keep = np.zeros_like(W)
    np.put_along_axis(keep, top, np.take_along_axis(W, top, 1), 1)
    return keep / keep.sum(1, keepdims=True)


# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
COL = bpy.context.collection
MATS = {}
SPEC = {  # roughness, metallic, alpha
    "Skin": (0.52, 0, 1), "Hair": (0.5, 0, 1), "Cloth": (0.86, 0, 1), "Shirt": (0.78, 0, 1), "Shoe": (0.55, 0, 1),
    "Frame": (0.24, 0.1, 1), "Lens": (0.05, 0, 0.14), "Eye": (0.12, 0, 1), "Teeth": (0.3, 0, 1), "Metal": (0.3, 1.0, 1), "Brow": (0.75, 0, 1),
}


def material(name):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    r, me, a = SPEC[name]
    b.inputs["Roughness"].default_value = r
    b.inputs["Metallic"].default_value = me
    b.inputs["Alpha"].default_value = a
    if a < 1:
        b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    else:
        at = nt.nodes.new("ShaderNodeVertexColor")
        at.layer_name = "Color"
        nt.links.new(at.outputs["Color"], b.inputs["Base Color"])
    MATS[name] = m
    return m


arm = bpy.data.armatures.new("Armature")
arm_ob = bpy.data.objects.new("Armature", arm)
COL.objects.link(arm_ob)
bpy.context.view_layer.objects.active = arm_ob
bpy.ops.object.mode_set(mode="EDIT")
for name, (par, a, c) in J.items():
    e = arm.edit_bones.new(name)
    e.head, e.tail = out(a).tolist(), out(c).tolist()
    if par:
        e.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode="OBJECT")


def decimate(v, t, target):
    if len(t) <= target:
        return v, t
    me = bpy.data.meshes.new("tmp")
    me.from_pydata(v.tolist(), [], t.tolist())
    o = bpy.data.objects.new("tmp", me)
    COL.objects.link(o)
    d = o.modifiers.new("d", "DECIMATE")
    d.ratio = target / len(t)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    nv = np.empty(len(ev.vertices) * 3)
    ev.vertices.foreach_get("co", nv)
    nt = np.empty(len(ev.loop_triangles) * 3, dtype=int)
    ev.loop_triangles.foreach_get("vertices", nt)
    bpy.data.objects.remove(o)
    return nv.reshape(-1, 3), nt.reshape(-1, 3)


def add(name, v, t, mat, col, W, bones, morphs=None):
    """v in sculpt world cm; col (n,3) linear; W (n, len(bones))."""
    me = bpy.data.meshes.new(name)
    t = np.asarray(t)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    first = np.unique(np.sort(t, 1), axis=0, return_index=True)[1]  # drop triangles the decimator doubled
    me.from_pydata(out(v).tolist(), [], t[np.sort(first)].tolist())
    me.shade_smooth()
    if col is not None:
        ca = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        ca.data.foreach_set("color", np.concatenate([np.broadcast_to(col, (len(v), 3)), np.ones((len(v), 1))], 1).astype(np.float32).ravel())
        me.color_attributes.active_color = ca
    me.materials.append(material(mat))
    o = bpy.data.objects.new(name, me)
    COL.objects.link(o)
    W = np.broadcast_to(W, (len(v), len(bones)))
    for i, b in enumerate(bones):
        g = o.vertex_groups.new(name=b)
        q = np.round(W[:, i] * 50).astype(int)
        for lv in np.unique(q):
            if lv:
                g.add(np.nonzero(q == lv)[0].tolist(), lv / 50, "REPLACE")
    if morphs:
        o.shape_key_add(name="Basis", from_mix=False)
        for k, d in morphs.items():
            if np.abs(d).max() < 1e-3:
                continue
            sk = o.shape_key_add(name=k, from_mix=False)
            sk.data.foreach_set("co", out(v + d).astype(np.float32).ravel())
            sk.value = 0
    o.parent = arm_ob
    md = o.modifiers.new("Armature", "ARMATURE")
    md.object = arm_ob
    return o


# ---------------------------------------------------------------- face shapes
def gauss(v, c, r):
    return np.exp(-np.sum(((v - np.array(c, float)) / np.array(r, float)) ** 2, 1))


HW = 2.85  # half-width of the mouth


def split(v):
    """0..1 strength of the upper/lower separation across the mouth, and which verts are below the lip line."""
    s = np.sqrt(np.clip(1 - (v[:, 0] / HW) ** 2, 0, 1))
    return s, v[:, 1] < S.mouth_line(v[:, 0])


def jaw_weight(v):
    s, low = split(v)
    x, y, z = v.T
    base = sstep(129.4, 122.6, y)
    w = np.where(low, base + (1 - base) * s, base * (1 - s * sstep(130.5, 126.4, y) * 1.0) * (1 - 0.0))
    w = np.where(~low, base * (1 - s), w)
    w *= sstep(-3.6, 2.2, z) * sstep(114.5, 119.8, y + 0.35 * np.clip(z, 0, 8))
    return w


def rot_x(v, c, a):
    q = v - np.array(c, float)
    co, si = np.cos(a), np.sin(a)
    return np.stack([q[:, 0], q[:, 1] * co - q[:, 2] * si, q[:, 1] * si + q[:, 2] * co], 1) + np.array(c, float)


def jaw_open(v, w):
    d = rot_x(v, (0, 129.0, -1.5), 0.27) - v
    d[:, 2] -= 0.25
    return d * w[:, None]


def blink(v, side, amount=1.0, wide=False, squint=False):
    ec = S.EYE * np.array([side, 1, 1])
    q = v - ec
    qx = q[:, 0] * side
    r = np.linalg.norm(q, axis=1)
    yaw = np.arctan2(qx, np.maximum(q[:, 2], 1e-3))
    pit = np.arcsin(np.clip(q[:, 1] / np.maximum(r, 1e-3), -1, 1))
    u, l = S.lid_edges(np.clip(yaw, 0.03 - 0.758, 0.03 + 0.758))
    pc = l + 0.16 * (u - l)
    if wide:
        tu, tl = u + 0.13, l - 0.05
    elif squint:
        tu, tl = u - 0.10, l + 0.20 * (u - l) * 1.3
    else:
        tu, tl = pc, pc
    pu, pd = u + 0.62, l - 0.55
    mid = (u + l) / 2
    new = np.where(pit >= mid, np.where(pit < u, tu, tu + (pit - u) / (pu - u) * (pu - tu)), np.where(pit > l, tl, tl + (pit - l) / (pd - l) * (pd - tl)))
    new = np.where((pit > pu) | (pit < pd), pit, new)
    w = sstep(S.EYE_R + 1.5, S.EYE_R + 0.55, r) * (q[:, 2] > -0.3) * sstep(1.25, 0.86, np.abs(yaw))
    a = pit + (new - pit) * w * amount
    # Lids travel over the ball, so push them out a touch while they move.
    rr = np.maximum(r, S.EYE_R + 0.09)
    n = np.stack([side * np.sin(yaw) * np.cos(a), np.sin(a), np.cos(yaw) * np.cos(a)], 1) * rr[:, None]
    return np.where((w > 1e-3)[:, None], n + ec - v, 0)


def face_morphs(v):
    s, low = split(v)
    x, y, z = v.T
    mz = S.MOUTH_Z
    M = {}
    M["jawOpen"] = jaw_open(v, jaw_weight(v))
    near = gauss(v, (0, MY, mz), (4.2, 2.4, 4.5))
    lipU = np.where(~low, s, 0) * sstep(129.4, 126.6, y) * sstep(mz - 4.5, mz - 1.5, z)
    lipL = np.where(low, s, 0) * sstep(122.6, 125.0, y) * sstep(mz - 4.5, mz - 1.5, z)

    def vec(a, b, c):
        return np.stack(np.broadcast_arrays(np.asarray(a, float), np.asarray(b, float), np.asarray(c, float)), 1)

    M["mouthFunnel"] = vec(-0.24 * x * near, 0.38 * lipU - 0.50 * lipL, 0.75 * near)
    M["mouthPucker"] = vec(-0.42 * x * near, 0.10 * lipU - 0.12 * lipL, 0.95 * near)
    M["mouthRollLower"] = vec(0 * x, 0.42 * lipL, -0.55 * lipL)
    M["mouthRollUpper"] = vec(0 * x, -0.16 * lipU, -0.30 * lipU)
    M["mouthShrugUpper"] = vec(0 * x, 0.26 * lipU, 0.22 * lipU)
    for side, sg in (("Left", 1), ("Right", -1)):
        g = gauss(v, (sg * 2.95, MY + 0.3, mz - 1.0), (2.1, 1.7, 2.6))
        ck = gauss(v, (sg * 4.3, 129.3, 6.2), (2.0, 1.7, 2.6))
        hs = sstep(-0.9, 0.9, sg * x)
        M["mouthSmile" + side] = vec(sg * 0.80 * g, 0.88 * g + 0.34 * ck, -0.42 * g + 0.26 * ck)
        M["mouthFrown" + side] = vec(sg * 0.05 * g, -0.72 * g, -0.1 * g)
        M["mouthStretch" + side] = vec(sg * 0.85 * g, -0.12 * g, -0.42 * g)
        M["mouthUpperUp" + side] = vec(0 * x, 0.52 * lipU * hs, 0.10 * lipU * hs)
        M["mouthLowerDown" + side] = vec(0 * x, -0.62 * lipL * hs, 0.05 * lipL * hs)
        M["cheekSquint" + side] = vec(0 * x, 0.42 * ck, 0.2 * ck)
        M["eyeBlink" + side] = blink(v, sg)
        M["eyeWide" + side] = blink(v, sg, wide=True)
        M["eyeSquint" + side] = blink(v, sg, squint=True)
    M["cheekPuff"] = sum(vec(sg * 0.8 * g, 0 * x, 0.6 * g) for sg, g in ((q, gauss(v, (q * 4.4, 126.8, 5.2), (2.2, 2.2, 2.6))) for q in (1, -1)))
    M.update(brow_morphs(v, 0.55))
    return M


def brow_morphs(v, k=1.0):
    x, y, z = v.T
    M = {}
    band = np.exp(-(((y - 135.7) / 2.1) ** 2)) * sstep(3.0, 5.5, z) if k < 1 else np.ones(len(v))
    inner = np.exp(-((x / 2.6) ** 2)) * band
    M["browInnerUp"] = np.stack([0 * x, 0.85 * inner * k, 0.05 * inner * k], 1)
    for side, sg in (("Left", 1), ("Right", -1)):
        on = sstep(-0.3, 1.0, sg * x) * band
        t = np.clip((sg * x - 1.2) / 4.8, 0, 1)
        M["browDown" + side] = np.stack([-sg * 0.22 * on * k, -(0.62 - 0.30 * t) * on * k, 0.06 * on * k], 1)
        o = np.clip(t * 1.25, 0, 1) * on
        M["browOuterUp" + side] = np.stack([0 * x, 0.85 * o * k, -0.02 * o * k], 1)
    return M


# ---------------------------------------------------------------- colours (linear)
SKIN = np.array([0.585, 0.292, 0.158])


def skin_colour(v, occ):
    x, y, z = v.T
    c = np.tile(SKIN, (len(v), 1))

    def mix(w, col):
        nonlocal c
        c = c * (1 - w[:, None]) + np.array(col) * w[:, None]

    red = sum(gauss(v, (q * 4.4, 128.8, 6.6), (2.2, 1.7, 3)) for q in (1, -1)) + 0.9 * gauss(v, (0, 129.7, 10), (1.6, 1.2, 1.8))
    mix(np.clip(red, 0, 1) * 0.30, (0.62, 0.23, 0.13))
    ear = sstep(7.3, 8.4, np.abs(x)) * (y > 127)
    mix(ear * 0.32, (0.60, 0.21, 0.13))
    beard = sstep(128.6, 126.6, y) * sstep(119, 121.5, y) * sstep(-1, 3, z)
    mix(beard * 0.13, (0.30, 0.18, 0.13))
    mz = S.MOUTH_Z
    s = np.clip(1 - (np.abs(x) / 2.95) ** 2.2, 0, 1)
    ly = y - S.mouth_line(x)
    lip = sstep(0.98 * s + 0.02, 0.70 * s, np.where(ly > 0, ly, -ly * 0.80)) * (np.abs(x) < 2.95) * (z > mz - 1.2)
    mix(lip * 0.72, (0.400, 0.150, 0.110))
    # everything inside the closed head surface, round the mouth, is mouth lining
    deep = -S.head_sdf(v.astype(np.float32), with_eyes=False, mouth=False)
    mix(sstep(0.22, 0.60, deep) * (np.abs(x) < 3.4) * (np.abs(ly) < 2.6) * (z > 2), (0.055, 0.010, 0.010))
    ec = np.stack([np.abs(x) - S.EYE[0], y - S.EYE[1], z - S.EYE[2]], 1)
    er = np.linalg.norm(ec, axis=1)
    mix(sstep(S.EYE_R + 0.9, S.EYE_R + 0.2, er) * (z > 5) * 0.28, (0.36, 0.15, 0.10))
    k = 0.42 + 0.58 * occ
    return c * np.stack([k, k**1.25, k**1.4], 1)


def cloth_colour(base, v, f, n, lo=0.35):
    o = S.ao(f, v, n)
    return np.array(base) * (lo + (1 - lo) * o)[:, None]


# ---------------------------------------------------------------- sculpt every part in parallel
JOBS = {
    "head": (S.head_sdf, (-10.4, 101.5, -12.6), (10.4, 147.5, 11.6), 0.14, 34000),
    "hair": (S.hair_sdf, (-11.5, 124, -14.0), (11.5, 151, 12), 0.17, 30000),
    "jacket": (S.jacket_sdf, (-41, 64, -12), (41, 121, 12), 0.30, 22000),
    "shirt": (S.shirt_sdf, (-15.5, 64, -9.5), (15.5, 119, 11), 0.25, 11000),
    "trousers": (S.trousers_sdf, (-16, 7.5, -10), (16, 80, 10), 0.33, 9000),
    "upper": (lambda p: S.shoe_sdf(p)[0], (-15, 0, -9), (15, 10.5, 16.5), 0.22, 6500),
    "sole": (lambda p: S.shoe_sdf(p)[1], (-15, -0.5, -9), (15, 3.4, 16.5), 0.2, 3000),
    "hand": (S.hand_sdf, (28, 59, -7), (55, 92, 6.5), 0.17, 9000),
}
S.head_sdf(np.zeros((1, 3), np.float32))  # settles MOUTH_Z before the threads start


def run(k):
    f, lo, hi, h, _ = JOBS[k]
    return S.mesh(f, lo, hi, h)


# hair uses the shared grid spacing, so it goes first and alone
RAW = {"hair": run("hair")}
with ThreadPoolExecutor(4) as ex:
    RAW.update(dict(zip([k for k in JOBS if k != "hair"], ex.map(run, [k for k in JOBS if k != "hair"]))))
print("sculpted", round(time.time() - T0, 1))


def part(k):
    f, *_, target = JOBS[k]
    v, t = decimate(*RAW[k], target)
    return v, t, S.grad(f, v.astype(np.float32)), f


HEAD = [1.0]
SPINE = ["Hips", "Spine", "Spine1", "Spine2"]

# ---- head
v, t, n, f = part("head")
occ = S.ao(f, v, n)
col = skin_colour(v, occ)
# close the resting mouth: the sculpted slit is only there to separate the lips
s, low = split(v)
g = np.exp(-(((v[:, 1] - S.mouth_line(v[:, 0])) / 0.42) ** 2)) * (v[:, 2] > S.MOUTH_Z - 1.0) * (s > 0)
v[:, 1] += np.where(low, 1, -1) * 0.155 * g
bones = ["Head", "Neck", "Spine2"]
W = np.zeros((len(v), 3))
h = sstep(117.0, 121.8, v[:, 1] + 0.42 * v[:, 2])
c_ = sstep(116.0, 111.0, v[:, 1])
W[:, 0], W[:, 2] = h, c_ * (1 - h)
W[:, 1] = 1 - W[:, 0] - W[:, 2]
add("Head_Skin", v, t, "Skin", col, W, bones, face_morphs(v))

# ---- hair
v, t, n, f = part("hair")
o_ = S.ao(f, v, n, (0.25, 0.6, 1.2))
add("Hair", v, t, "Hair", np.array([0.017, 0.0135, 0.0125]) * (0.35 + 0.9 * o_)[:, None], HEAD, ["Head"])

# ---- brows, lashes
v, t = S.brows()
add("Brows", v, t, "Brow", (0.012, 0.009, 0.008), HEAD, ["Head"], brow_morphs(v))
for side, sg in (("Left", 1), ("Right", -1)):
    v, t = S.lash_line(sg)
    add("Lash_" + side, v, t, "Brow", (0.010, 0.007, 0.007), HEAD, ["Head"], {"eyeBlink" + side: blink(v, sg), "eyeWide" + side: blink(v, sg, wide=True), "eyeSquint" + side: blink(v, sg, squint=True)})


# ---- eyes: rings around the gaze axis, so iris and pupil edges are crisp
def eyeball():
    iris, pup = 0.555, 0.265
    th = np.concatenate([[0], np.linspace(0.05, pup, 4), np.linspace(pup + 0.012, iris - 0.05, 9), [iris - 0.012, iris + 0.012], np.linspace(iris + 0.06, 1.75, 12)])
    m = 48
    ph = np.linspace(0, 2 * np.pi, m, endpoint=False)
    vs, cs = [np.array([[0, 0, S.EYE_R]])], [np.zeros((1, 3)) + 0.004]
    rng = np.random.default_rng(3)
    streak = 0.75 + 0.5 * rng.random(m)
    for a in th[1:]:
        r = S.EYE_R
        vs.append(np.stack([r * np.sin(a) * np.cos(ph), r * np.sin(a) * np.sin(ph), np.full(m, r * np.cos(a))], 1))
        if a <= pup:
            c = np.full((m, 3), 0.004)
        elif a < iris:
            k = (a - pup) / (iris - pup)
            base = np.array([0.125, 0.052, 0.020]) * (0.75 + 0.6 * np.sin(np.pi * k)) * (1 - 0.72 * k**6)
            low_ = 1 + 0.8 * np.clip(-np.sin(ph), 0, 1)  # light pooling in the lower iris
            c = base * (streak * low_)[:, None]
        else:
            k = np.clip((a - iris) / 0.6, 0, 1)
            c = np.array([0.80, 0.77, 0.74]) * (1 - k * 0.25) + np.array([0.0, -0.06, -0.07]) * k
            c = np.tile(c, (m, 1))
        cs.append(c)
    tr = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
    for q in range(len(th) - 2):
        for i in range(m):
            a, b = 1 + q * m + i, 1 + q * m + (i + 1) % m
            tr += [(a, a + m, b + m), (a, b + m, b)]
    return np.concatenate(vs), np.array(tr), np.concatenate(cs)


ev, et, ec_ = eyeball()
for side, sg in (("Left", 1), ("Right", -1)):
    add("Eye_" + side, ev + S.EYE * np.array([sg, 1, 1]), et, "Eye", ec_, HEAD, [side + "Eye"])


# ---- teeth and tongue
def teeth(y0, y1, z, rad, edge, n=12, pitch=0.225):
    """One dental arch as a closed strip. y0 is the gum side, y1 the biting edge."""
    per, half = 8, n * pitch / 2
    A = np.linspace(-half, half, n * per + 1)
    ph = (A + half) / pitch % 1.0
    gap = np.minimum(ph, 1 - ph)
    bulge = 1 - np.exp(-((gap / 0.09) ** 2))
    size = 1 - 0.16 * np.clip(np.abs(A) / half, 0, 1)
    ring = [(0.00, 0.0), (0.10, 0.3), (0.12, 0.7), (0.05, 0.95), (-0.10, 1.0), (-0.30, 0.9), (-0.34, 0.0)]
    vs, cs = [], []
    for dr, k in ring:
        rr = rad + dr + 0.045 * bulge * (dr > -0.05)
        yy = y0 + (y1 - y0) * k * size - edge * 0.07 * (1 - bulge) * (k > 0.8)
        vs.append(np.stack([rr * np.sin(A) * 1.06, yy, z - rad + rr * np.cos(A)], 1))
        shade = (0.62 + 0.38 * bulge) * (1 - 0.5 * np.clip(np.abs(A) / half, 0, 1) ** 2) * (0.55 + 0.45 * min(1, k * 2))
        cs.append(np.array(TOOTH) * shade[:, None])
    m, q = len(A), len(ring)
    tr = []
    for i in range(q):
        for a in range(m - 1):
            b0, b1 = i * m + a, (i + 1) % q * m + a
            tr += [(b0, b1, b1 + 1), (b0, b1 + 1, b0 + 1)] if edge > 0 else [(b0, b1 + 1, b1), (b0, b0 + 1, b1 + 1)]
    return np.concatenate(vs), np.array(tr), np.concatenate(cs)


TOOTH = (0.80, 0.76, 0.68)
mz = S.MOUTH_Z
v, t, c = teeth(MY + 1.30, MY - 0.34, mz - 0.62, 2.45, -1)
add("Teeth_Upper", v, t, "Teeth", c, HEAD, ["Head"], {"mouthPucker": np.zeros_like(v)})
v, t, c = teeth(MY - 1.45, MY - 0.36, mz - 1.02, 2.25, 1)
one = np.ones(len(v))
add("Teeth_Lower", v, t, "Teeth", c * 0.92, HEAD, ["Head"], {"jawOpen": jaw_open(v, one)})
tv, tt = S.mesh(lambda p: S.ell(p, (0, MY - 1.15, mz - 2.35), (1.65, 0.52, 1.75)), (-2, MY - 2, mz - 4.6), (2, MY, mz), 0.2)
add("Tongue", tv, tt, "Skin", (0.42, 0.10, 0.09), HEAD, ["Head"], {"jawOpen": jaw_open(tv, np.ones(len(tv))) * 0.9, "tongueOut": np.stack([0 * tv[:, 0], 0.75 * sstep(mz - 3, mz - 0.7, tv[:, 2]), 0.35 * sstep(mz - 3.5, mz - 1, tv[:, 2])], 1)})

# ---- glasses and ear studs
v, t = S.glasses()
add("Glasses", v, t, "Frame", (0.010, 0.010, 0.012), HEAD, ["Head"])
v, t = S.lenses()
add("Lenses", v, t, "Lens", None, HEAD, ["Head"])
ball = S.mesh(lambda p: S.sph(p, (0, 0, 0), 0.24), (-0.4,) * 3, (0.4,) * 3, 0.1)
v, t = S.merge([(ball[0] + np.array([q * 8.55, 129.25, -0.35]), ball[1]) for q in (1, -1)])
add("Studs", v, t, "Metal", (0.8, 0.8, 0.82), HEAD, ["Head"])

# ---- clothes (sculpted at natural size, then shrunk to the body)
arms = [s_ + b for s_ in ("Left", "Right") for b in ("Shoulder", "Arm", "ForeArm")]
v, t, n, f = part("jacket")
jc = cloth_colour((0.046, 0.048, 0.054), v, f, n)
jw = B(v)
jb = SPINE + arms
JW = weights(jw, t, jb, 9)
add("Jacket", jw, t, "Cloth", jc, JW, jb)
JT = cKDTree(jw)


def follow(v):
    return JW[JT.query(v)[1]]


# zip teeth along both front edges, chest-pocket zip, pulls
zs = []
ys = np.linspace(67.5, 106, 60)
edge = np.array([[float(S.jacket_open(np.array([[0, y, 0]]))[0]) + 0.10, y, 0] for y in ys])
edge[:, 2] = [S._surf_z(lambda q: S.jacket_solid(q, 0.95), x, y, 14.0) + 0.02 for x, y, _ in edge]
z0 = S.tube(edge, 0.20, 6)
zs += [z0, S.flip_x(z0)]
pk = np.array([[x, 98.8 + 0.05 * x, S._surf_z(lambda q: S.jacket_solid(q, 0.95), x, 98.8, 14.0) + 0.02] for x in np.linspace(6.6, 10.6, 9)])
zs.append(S.tube(pk, 0.17, 6))
x0, y0, z_ = edge[0]
zs.append(S.tube([(x0, y0 - 0.2, z_ + 0.2), (x0 + 0.05, y0 - 2.6, z_ + 0.35)], 0.26, 6, squash=0.5))
v, t = S.merge(zs)
v = B(v)
add("Zip", v, t, "Metal", (0.33, 0.33, 0.35), follow(v), jb)

v, t, n, f = part("shirt")
sw = B(v)
add("Shirt", sw, t, "Shirt", cloth_colour((0.72, 0.71, 0.69), v, f, n, 0.30), weights(sw, t, SPINE, 6), SPINE)
btn = []
for y in np.arange(70, 104, 6.2):
    zz = S._surf_z(S.shirt_sdf, 0.0, y, 14.0)
    btn.append(S.tube([(0, y, zz - 0.05), (0, y, zz + 0.13)], 0.42, 14, up=(0, 1, 0)))
v, t = S.merge(btn)
v = B(v)
add("Buttons", v, t, "Shoe", (0.42, 0.41, 0.40), weights(v, t, SPINE, 0), SPINE)

legs = [s_ + b for s_ in ("Left", "Right") for b in ("UpLeg", "Leg")]
v, t, n, f = part("trousers")
pw = B(v)
add("Trousers", pw, t, "Cloth", cloth_colour((0.0125, 0.0128, 0.0155), v, f, n), weights(pw, t, ["Hips"] + legs, 8), ["Hips"] + legs)

feet = [s_ + b for s_ in ("Left", "Right") for b in ("Foot", "ToeBase")]
v, t, n, f = part("upper")
add("Shoe_Upper", B(v), t, "Shoe", cloth_colour((0.74, 0.74, 0.73), v, f, n), weights(B(v), t, feet, 5), feet)
v, t, n, f = part("sole")
add("Shoe_Sole", B(v), t, "Shoe", cloth_colour((0.60, 0.60, 0.585), v, f, n), weights(B(v), t, feet, 5), feet)
# laces
lc = []
c, s_ = np.cos(-0.16), np.sin(-0.16)
R = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]])
up_f = JOBS["upper"][0]
for z in np.linspace(3.2, 8.0, 5):
    row = []
    for x in np.linspace(-1.9, 1.9, 9):
        w = R @ np.array([x, 0, z + 0.25 * abs(x)]) + np.array([S.ANKLE[0], 0, S.ANKLE[2]])
        y = 11.0
        for _ in range(60):
            y -= 0.7 * float(up_f(np.array([[w[0], y, w[2]]], np.float32))[0])
        row.append([w[0], y + 0.08, w[2]])
    lc.append(S.tube(row, 0.30, 7, squash=0.7, up=(0, 1, 0)))
lc += [S.flip_x(q) for q in lc]
v, t = S.merge(lc)
add("Laces", B(v), t, "Shoe", (0.80, 0.80, 0.79), weights(B(v), t, feet, 0), feet)

# ---- hands and watch
v, t, n, f = part("hand")
occ = S.ao(f, v, n, (0.2, 0.5, 1.0))
hb = ["LeftForeArm", "LeftHand"] + [f"LeftHand{q}{i}" for q in S.FINGER_NAMES for i in (1, 2, 3)]
hw = B(v)
W = weights(hw, t, hb, 2, 6)
k = (0.45 + 0.55 * occ)[:, None]
tip = np.zeros(len(v))
for q in S.FINGERS:
    tip = np.maximum(tip, np.exp(-np.sum((v - S.hand_to_world(np.array(q["p"][3]))) ** 2, 1) / 1.6))
hc = (SKIN * 0.97 * (1 - 0.22 * tip[:, None]) + np.array([0.60, 0.24, 0.15]) * 0.22 * tip[:, None]) * np.concatenate([k, k**1.25, k**1.4], 1)
add("Hand_Left", hw, t, "Skin", hc, W, hb)
add("Hand_Right", hw * np.array([-1, 1, 1]), t[:, ::-1], "Skin", hc, W, [q.replace("Left", "Right") for q in hb])


def ring(al, r, w_, th, n_=36):
    n_v = np.array([-0.766, -0.643, 0.0])
    a = np.linspace(0, 2 * np.pi, n_, endpoint=False)
    c0 = S.WRIST + S.ARM_DIR * al
    pts = [c0 + r * (np.cos(q) * n_v + np.sin(q) * np.array([0, 0, 1.0])) for q in a]
    return S.tube(pts, np.full(n_, w_), 8, squash=th / w_, closed=True, up=np.array([p_ - c0 for p_ in pts]))


v, t = ring(-1.7, 2.22, 0.95, 0.20)
one = np.zeros((1, 2))
one[0, 0] = 1
wb = ["LeftForeArm", "LeftHand"]
add("Watch_Band", B(v), t, "Brow", (0.012, 0.012, 0.014), one, wb)
o_dir = np.array([0.766, 0.643, 0.0])
c0 = S.WRIST - S.ARM_DIR * 1.7
v, t = S.tube([c0 + o_dir * 2.05, c0 + o_dir * 2.75], 1.62, 28, up=S.ARM_DIR)
add("Watch_Case", B(v), t, "Frame", (0.02, 0.02, 0.022), one, wb)
v, t = S.tube([c0 + o_dir * 2.7, c0 + o_dir * 2.80], 1.30, 28, up=S.ARM_DIR)
add("Watch_Face", B(v), t, "Eye", (0.012, 0.030, 0.055), one, wb)

print("built", round(time.time() - T0, 1), "tris", sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"))
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format="GLB", export_yup=True, export_skins=True, export_morph=True, export_morph_normal=True, export_animations=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_apply=False)
print("exported", round(time.time() - T0, 1))
