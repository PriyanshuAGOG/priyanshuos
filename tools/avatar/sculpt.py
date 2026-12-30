"""
Sculpts Priyanshu's 3D character as signed-distance fields and meshes them.

Units here are centimetres, Y up, +Z towards the viewer, feet at y = 0.
"Left"/"Right" are the CHARACTER's own sides: his left is +X.
Everything that defines the likeness (face proportions, hair, glasses, clothes)
lives in this file; build_avatar.py adds the skeleton, face shapes and export.
"""
import numpy as np
from skimage import measure

EYE = np.array([3.6, 132.9, 4.95])  # his left eye centre; mirror x for the right
EYE_R = 2.35
MOUTH_Y = 126.0
# The body is sculpted at natural size, then shrunk towards the neck: a bigger head reads better at small sizes.
BODY_SCALE = 0.86
BODY_PIVOT = np.array([0.0, 113.0, -1.6])
BODY_LIFT = np.array([0.0, 2.1, 0.0])  # shortens the neck


def body_to_world(v):
    return BODY_PIVOT + BODY_LIFT + BODY_SCALE * (np.asarray(v, float) - BODY_PIVOT)


def world_to_body(v):
    return (v - (BODY_PIVOT + BODY_LIFT).astype(np.float32)) / np.float32(BODY_SCALE) + BODY_PIVOT.astype(np.float32)


ARM_DIR = np.array([0.643, -0.766, 0.0])
SHOULDER = np.array([14.2, 110.6, -1.2])
UPPER, FORE = 22.0, 20.0
ELBOW = SHOULDER + ARM_DIR * UPPER
WRIST = ELBOW + ARM_DIR * FORE
HIP = np.array([6.6, 70.0, -0.4])
KNEE = np.array([7.2, 38.5, 0.2])
ANKLE = np.array([7.6, 8.0, -1.2])


# ---------------------------------------------------------------- primitives
def V(*a):
    return np.array(a, dtype=np.float32)


def length(p):
    return np.sqrt(np.sum(p * p, axis=-1))


def ell(p, c, r):
    q = p - V(*c)
    r = V(*r)
    k0 = length(q / r)
    k1 = length(q / (r * r))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)


def sph(p, c, r):
    return length(p - V(*c)) - r


def cap(p, a, b, ra, rb=None):
    a, b = V(*a), V(*b)
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / float(ab @ ab), 0, 1)
    return length(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def rbox(p, c, half, r, R=None):
    q = p - V(*c)
    if R is not None:
        q = q @ np.asarray(R, dtype=np.float32)
    q = np.abs(q) - V(*half) + r
    return length(np.maximum(q, 0)) + np.minimum(np.max(q, axis=-1), 0) - r


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mir(p):
    """Mirror to +x: sculpt one side, get both."""
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def interp(y, ys, vs):
    return np.interp(y, ys, vs).astype(np.float32)


# ---------------------------------------------------------------- head
def head_base(p):
    m = mir(p)
    d = ell(p, (0, 137.0, -1.4), (8.0, 8.9, 9.4))
    d = smin(d, ell(p, (0, 131.0, 0.9), (7.35, 9.0, 7.2)), 2.5)
    d = smin(d, ell(p, (0, 126.6, 1.7), (5.7, 4.9, 5.9)), 3.0)
    d = smin(d, ell(m, (2.9, 124.0, 2.6), (2.3, 2.2, 3.2)), 2.4)  # jaw corners
    d = smin(d, ell(p, (0, 122.2, 5.5), (2.2, 1.7, 1.9)), 2.4)  # chin
    d = smin(d, ell(m, (4.0, 129.5, 4.9), (2.3, 2.2, 2.2)), 2.2)  # cheeks
    d = smin(d, cap(m, (0.9, 135.6, 7.1), (4.6, 135.5, 5.6), 0.95), 1.6)  # brow ridge
    d = smax(d, -ell(m, (3.6, 132.9, 9.9), (2.7, 1.9, 2.5)), 1.5)  # eye sockets
    return d


def _surf_z(f, x, y, z0=16.0):
    z = z0
    for _ in range(90):
        dd = float(f(np.array([[x, y, z]], dtype=np.float32))[0])
        z -= dd * 0.8
        if dd < 1e-3:
            break
    return z


MOUTH_Z = None


def mouth_line(x):
    """Rest height of the lip line: a relaxed, slightly upturned mouth."""
    ax = np.abs(x)
    return MOUTH_Y - 0.05 + 0.10 * np.exp(-((ax - 0.75) / 0.5) ** 2) + 0.048 * ax**1.6


SLIT = 0.17  # half-height of the lip slit: wide enough that the mesher never bridges it


def head_sdf(p, with_eyes=True, mouth=True):
    global MOUTH_Z
    if MOUTH_Z is None:
        MOUTH_Z = _surf_z(head_base, 0.0, MOUTH_Y)
    m = mir(p)
    mz = MOUTH_Z
    d = head_base(p)
    d = smin(d, ell(p, (0, 126.2, mz - 2.0), (3.5, 2.6, 2.5)), 1.6)  # muzzle volume behind the lips
    # nose
    d = smin(d, cap(p, (0, 134.2, 6.95), (0, 130.4, 9.0), 0.55, 0.85), 1.1)
    d = smin(d, ell(p, (0, 129.85, 9.25), (1.08, 0.98, 1.15)), 0.8)
    d = smin(d, ell(m, (1.2, 129.4, 8.3), (0.74, 0.72, 1.05)), 0.55)
    d = smax(d, -ell(m, (0.72, 128.62, 9.05), (0.42, 0.36, 0.62)), 0.3)
    # lips
    lz = mz + 0.42
    up = cap(m, (0.0, MOUTH_Y + 0.42, lz + 0.06), (0.75, MOUTH_Y + 0.52, lz + 0.02), 0.50, 0.50)
    up = smin(up, cap(m, (0.75, MOUTH_Y + 0.50, lz), (2.85, MOUTH_Y + 0.24, lz - 1.15), 0.48, 0.15), 0.35)
    lo = smin(cap(m, (0.0, MOUTH_Y - 0.58, lz + 0.05), (1.2, MOUTH_Y - 0.52, lz - 0.16), 0.68, 0.58), cap(m, (1.2, MOUTH_Y - 0.52, lz - 0.16), (2.8, MOUTH_Y + 0.05, lz - 1.12), 0.56, 0.14), 0.35)
    d = smin(d, up, 0.40)
    d = smin(d, lo, 0.45)
    d = smax(d, -cap(p, (0, 127.35, lz + 0.72), (0, 128.4, lz + 1.0), 0.30, 0.22), 0.5)  # philtrum
    d = smax(d, -ell(p, (0, 124.35, mz + 1.0), (1.6, 0.38, 0.75)), 0.9)  # fold under the lower lip
    # mouth: a hair-thin slit between the lips opening into a cavity
    slit = np.maximum(np.abs(p[..., 1] - mouth_line(p[..., 0])) - SLIT * np.clip(1.25 - (np.abs(p[..., 0]) / 2.9) ** 4, 0, 1), np.abs(p[..., 0]) - 2.85)
    slit = np.maximum(slit, (mz - 1.6) - p[..., 2])
    cav = ell(p, (0, MOUTH_Y - 0.1, mz - 2.3), (3.1, 1.9, 2.45))
    if mouth:
        d = np.maximum(d, -np.minimum(slit, cav))
    # ears
    c, s = np.cos(0.42), np.sin(0.42)
    R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]).T
    e = p.copy()
    e[..., 0] = np.abs(e[..., 0])
    q = (e - V(7.75, 131.4, -1.1)) @ R.astype(np.float32)
    lobe = smin(ell(q, (0.45, 0.7, -0.2), (0.62, 2.35, 1.6)), ell(q, (0.35, -1.75, 0.45), (0.5, 1.05, 0.85)), 0.8)
    lobe = smax(lobe, -ell(q, (1.25, 0.6, 0.15), (0.72, 1.55, 0.95)), 0.35)
    lobe = smin(lobe, ell(q, (0.62, -0.1, 0.95), (0.3, 0.65, 0.35)), 0.3)
    d = smin(d, lobe, 0.6)
    # neck, running down into the open collar
    n = cap(p, (0, 106, -2.4), (0, 124.5, -1.9), 4.4, 3.95)
    q = world_to_body(p)
    chest = smax(smax(torso(q, -0.75), q[..., 1] - 113.0, 2.0), 98.0 - q[..., 1], 1.0) * BODY_SCALE
    n = smin(n, chest, 2.6)
    n = smin(n, cap(m, (1.0, 111.4, 2.0), (3.7, 119.5, -1.8), 0.5, 0.45), 1.6)
    d = smin(d, n, 1.7)
    if with_eyes:
        # Eyelids: a shell hugging the eyeball with an almond opening cut out of it.
        ec = V(EYE[0], EYE[1], EYE[2])
        r = length(m - ec)
        lid = smin(d, np.where(m[..., 2] > ec[2] - 0.5, r - (EYE_R + 0.33), 9.0), 0.9)
        d = np.maximum(lid, -(r - (EYE_R + 0.03)))
        q = m - ec
        yaw = np.arctan2(q[..., 0], np.maximum(q[..., 2], 1e-3))
        pit = np.arcsin(np.clip(q[..., 1] / np.maximum(r, 1e-3), -1, 1))
        u, l = lid_edges(yaw)
        op = np.maximum(pit - u, l - pit) * EYE_R
        op = np.where((q[..., 2] > 0.2) & (r < EYE_R + 1.9), op, 9.0)
        d = smax(d, -op, 0.16)
    return d


def lid_edges(yaw):
    """Upper and lower lid edge pitch (radians) across the eye. +yaw is towards the temple."""
    c = 0.03
    w = 0.76
    t = np.clip((yaw - c) / w, -1, 1)
    tilt = 0.055 * t
    u = 0.415 * (1 - np.abs(t) ** 2.5) ** 0.75 + tilt - 0.02
    l = -0.335 * (1 - np.abs(t) ** 2.2) ** 0.9 + tilt - 0.02
    return u, l


# ---------------------------------------------------------------- hair
def _spline(pts, n):
    pts = np.asarray(pts, dtype=float)
    P = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    segs = len(pts) - 1
    for t in np.linspace(0, segs, n):
        i = min(int(t), segs - 1)
        f = t - i
        a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3))
    return np.array(out)


def skull(p):
    return ell(p, (0, 137.0, -1.4), (8.0, 8.9, 9.4))


def scalp_point(x, z):
    """Highest skull point above (x, z)."""
    v = 1 - (x / 8.0) ** 2 - ((z + 1.4) / 9.4) ** 2
    return np.array([x, 137.0 + 8.9 * np.sqrt(max(v, 0.0)), z])


def hair_locks():
    """Side-swept waves: parted on his right, volume rolling over to his left."""
    rng = np.random.default_rng(11)
    L = []
    # Fringe and top: rows of locks from the hairline to the crown.
    rows = [(7.1, 0.9, 1.1), (5.4, 1.15, 1.2), (3.4, 1.2, 1.25), (1.4, 1.15, 1.25), (-0.8, 1.0, 1.25), (-3.0, 0.9, 1.25), (-5.2, 0.8, 1.25), (-7.0, 0.7, 1.2)]
    for ri, (z, lift, rad) in enumerate(rows):
        for x in np.linspace(-5.9, 4.4, 9):
            x0 = x + rng.uniform(-0.4, 0.4) + 0.5 * (ri % 2)
            z0 = z - 0.055 * x0 * x0 * (1.1 if z > 3 else 0.5) + rng.uniform(-0.35, 0.35)
            a = scalp_point(np.clip(x0, -7, 7), np.clip(z0, -9.5, 7.2))
            front = sstep(1.0, 6.0, z)
            sweep = 4.6 + rng.uniform(-1.0, 1.2)
            lf = lift * rng.uniform(0.8, 1.2)
            wv = rng.uniform(-0.55, 0.55)
            b = a + np.array([sweep * 0.18, lf * (1.0 + 0.45 * front), 1.0 * front - 0.3 + wv])
            c_ = scalp_point(np.clip(x0 + sweep * 0.62, -7.4, 7.3), np.clip(z0 - 0.6, -9.8, 7.4)) + np.array([0.1, lf * 1.15, 0.8 * front - 0.6 - wv])
            e = scalp_point(np.clip(x0 + sweep * 1.1, -7.6, 7.45), np.clip(z0 - 1.6, -10, 7.0)) + np.array([0.25, 0.35, 0.2 * front - 0.7 + 0.5 * wv])
            L.append((_spline([a, b, c_, e], 11), rad * rng.uniform(0.8, 1.15), 0.22))
    # The fringe: long waves that roll across the hairline from the parting.
    for k, (y0, z0, rr) in enumerate([(139.9, 6.2, 1.15), (140.9, 6.5, 1.3), (141.9, 6.0, 1.35), (143.0, 5.0, 1.4)]):
        L.append((_spline([(-5.9 + 0.5 * k, y0 - 0.6, z0 - 1.9), (-3.2 + 0.3 * k, y0 + 1.5, z0 + 0.9), (0.6 + 0.3 * k, y0 + 1.75, z0 + 1.5), (4.0 + 0.2 * k, y0 + 0.5, z0 + 0.4), (6.9 + 0.1 * k, y0 - 2.2, z0 - 2.9)], 14), rr, 0.2))
    # A few loose ends falling on the left of the forehead.
    for x0, y0, r in [(2.6, 141.6, 0.85), (4.2, 141.2, 0.9), (5.6, 140.3, 0.85), (6.5, 138.6, 0.8)]:
        z = 6.9 - 0.06 * x0 * x0
        L.append((_spline([(x0 - 2.4, y0 + 2.2, z - 0.6), (x0 - 0.8, y0 + 1.7, z + 0.9), (x0 + 0.7, y0 + 0.1, z + 0.55), (x0 + 1.25, y0 - 1.5, z - 0.55)], 11), r, 0.12))
    # Right of the parting: brushed up and back.
    for z in np.linspace(4.6, -6.5, 9):
        a = np.array([-6.5 - 0.02 * (6 - z), 139.6, z - 0.7])
        L.append((_spline([a + (-0.3, -1.2, 0), a + (-0.95, 1.4, -0.5), a + (-0.5, 3.3, -1.5), a + (1.3, 4.9, -2.6)], 10), 1.35, 0.25))
    # Left side: the swept ends tuck down towards the ear.
    for z in np.linspace(4.4, -7.0, 10):
        a = np.array([5.7, 142.4 - 0.02 * z * z, z])
        L.append((_spline([a, a + (1.2, -0.8, -0.5), a + (2.5, -2.6, -1.2), a + (2.35, -5.2, -2.0)], 10), 1.15, 0.12))
    # Crown and back.
    for ang in np.linspace(-1.35, 1.35, 9):
        s, c = np.sin(ang), np.cos(ang)
        a = np.array([3.4 * s, 145.0, -6.0 - 1.5 * c])
        L.append((_spline([a, (6.0 * s, 143.2, -6.0 - 4.9 * c), (7.7 * s, 139.2, -3.6 - 7.6 * c), (7.7 * s, 135.0, -3.2 - 7.7 * c)], 11), 1.45, 0.3))
    return L


def lock_sdf(p, pts, r0, tip):
    """Tapered tube with strand grooves; evaluated only near the lock."""
    n = len(pts)
    t = np.linspace(0, 1, n)
    rad = r0 * (0.55 + 0.45 * np.sin(np.pi * np.clip(t * 0.9 + 0.12, 0, 1))) * (1 - (1 - tip) * sstep(0.55, 1.0, t))
    best = np.full(p.shape[:-1], 1e3, dtype=np.float32)
    ang = np.zeros_like(best)
    for i in range(n - 1):
        a, b = pts[i].astype(np.float32), pts[i + 1].astype(np.float32)
        ab = b - a
        h = np.clip(((p - a) @ ab) / float(ab @ ab), 0, 1)
        q = p - a - h[..., None] * ab
        d = length(q) - (rad[i] + (rad[i + 1] - rad[i]) * h)
        T = ab / np.linalg.norm(ab)
        N = np.cross(T, [0, 0, 1.0])
        N /= np.linalg.norm(N) + 1e-6
        B = np.cross(T, N)
        th = np.arctan2(q @ B.astype(np.float32), q @ N.astype(np.float32))
        k = d < best
        best = np.where(k, d, best)
        ang = np.where(k, th, ang)
    return best + 0.075 * np.cos(ang * 9.0) + 0.05 * np.cos(ang * 4.0 + 1.0)


def hair_sdf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # Short sides and back: a shell over the skull, trimmed to a hairline.
    shell = np.minimum(skull(p), ell(p, (0, 132.5, -3.0), (7.7, 7.6, 7.6))) - (0.12 + 0.72 * sstep(126.0, 134.5, y))
    side = np.abs(x) > 5.2
    ax = np.abs(x)
    front = 140.0 - 0.10 * np.maximum(ax - 3.0, 0) ** 2.0
    burn = 131.8 + 9.0 * sstep(2.6, 4.7, z)  # sideburns in front of the ears
    back = np.interp(z, [-12, -6, -3.2, -2.6], [126.6, 128.2, 130.2, 133.6]).astype(np.float32)
    lim = np.where(z > 4.7, front, np.where(z > 0.55, burn, np.where(z > -2.6, 134.9, back)))
    lim = np.where(side | (z < 0.5), lim, np.maximum(lim, front))
    grain = 0.05 * np.cos((np.arctan2(x, z + 1.4) * 26.0) + 0.35 * y)
    d = smax(shell + grain, (lim - y) * 0.8, 0.5)
    lo, hi = p.reshape(-1, 3).min(0), p.reshape(-1, 3).max(0)
    for pts, r0, tip in hair_locks():
        a, b = pts.min(0) - r0 - 0.9, pts.max(0) + r0 + 0.9
        if np.any(b < lo) or np.any(a > hi):
            continue
        if p.ndim == 4:
            s = tuple(slice(max(0, int((a[i] - lo[i]) / GRID.h)), max(0, int((b[i] - lo[i]) / GRID.h) + 2)) for i in range(3))
            d[s] = smin(d[s], lock_sdf(p[s], pts, r0, tip), 0.32)
        else:
            d = smin(d, lock_sdf(p, pts, r0, tip), 0.32)
    # Keep the face clear.
    m = mir(p)
    d = smax(d, -ell(m, (2.4, 133.4, 9.0), (4.2, 6.0, 4.2)), 0.6)
    return d


# ---------------------------------------------------------------- clothes and body
TORSO_Y = [62, 66, 72, 80, 90, 100, 106, 110, 113, 115.5]
TORSO_A = [12.6, 12.9, 12.7, 12.3, 13.0, 14.6, 15.0, 13.6, 9.4, 5.6]
TORSO_B = [8.4, 8.7, 8.4, 8.1, 8.5, 9.0, 8.6, 7.5, 6.3, 5.4]
TORSO_C = [-0.4, -0.4, -0.4, -0.4, -0.4, -0.5, -0.9, -1.3, -1.7, -1.9]


def torso(p, off=0.0):
    y = p[..., 1]
    a, b, c = (interp(y, TORSO_Y, v) for v in (TORSO_A, TORSO_B, TORSO_C))
    a, b = a + off, b + off
    x, z = p[..., 0], p[..., 2] - c
    n = 2.35
    k = (np.abs(x / a) ** n + np.abs(z / b) ** n) ** (1 / n)
    return (k - 1) * np.minimum(a, b) * 0.92


def arm_t(m):
    """Distance along the arm (0 shoulder, UPPER elbow) for his left arm."""
    return (m - SHOULDER.astype(np.float32)) @ ARM_DIR.astype(np.float32)


def folds(p, amp=1.0):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    return amp * (0.16 * np.sin(0.62 * y + 0.55 * x + 1.7 * np.sin(0.21 * z + 0.3 * x)) + 0.09 * np.sin(1.13 * y - 0.8 * z + 0.7 * x))


def jacket_solid(p, off):
    m = mir(p)
    d = torso(p, off)
    s = SHOULDER
    end = ELBOW + ARM_DIR * 8.6
    el = ELBOW + np.array([0, 0, 0.0])
    sl = smin(cap(m, s + (-2.6, 0.4, 0), s + ARM_DIR * 6, 5.0 + off * 0.8, 5.05 + off * 0.8), cap(m, s + ARM_DIR * 6, el, 5.05 + off * 0.8, 4.35 + off * 0.8), 1.2)
    sl = smin(sl, cap(m, el, end, 4.35 + off * 0.8, 3.95 + off * 0.8), 1.0)
    t = arm_t(m)
    sl = sl + (0.20 * np.sin(1.25 * t + 0.6 * m[..., 2]) * np.exp(-(((t - UPPER) / 6.5) ** 2))) + 0.10 * np.sin(0.8 * t + 1.1 * m[..., 2])
    d = smin(d, sl, 2.6)
    return d + folds(p, 0.55)


def jacket_open(p):
    """Half-width of the front opening at height y."""
    return interp(p[..., 1], [64, 70, 85, 98, 106, 110, 114, 119], [3.9, 4.1, 4.5, 4.9, 5.1, 5.0, 4.6, 5.0])


def jacket_sdf(p):
    m = mir(p)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    outer = jacket_solid(p, 0.95)
    inner = jacket_solid(p, 0.30)
    at = arm_t(m)
    inner = np.where((m[..., 0] > 12.5) & (at < UPPER + 4.8), 9.0, inner)
    # hem rib and cuffs
    hem = np.maximum(torso(p, 1.25) + 0.07 * np.cos(np.arctan2(x, z) * 62), np.abs(y - 67.6) - 1.7)
    outer = smin(np.maximum(outer, 66.0 - y), hem, 0.35)
    t = arm_t(m)
    end = ELBOW + ARM_DIR * 8.6
    ax = m - end.astype(np.float32)
    al = ax @ ARM_DIR.astype(np.float32)
    rr = length(ax - al[..., None] * ARM_DIR.astype(np.float32))
    cuff = np.maximum(np.abs(rr - 4.35) - 0.62, np.abs(al + 0.6) - 1.55)
    outer = np.where(t > UPPER * 0.5, np.maximum(outer, al - 0.4), outer)
    d = np.maximum(outer, -inner)
    d = np.minimum(d, cuff - 0.12)
    # front opening
    d = smax(d, jacket_open(p) - np.abs(x) - 60.0 * (z < 0.2), 0.45)
    d = np.maximum(d, 65.9 - y)
    # neck hole
    d = np.maximum(d, -np.maximum(ell(p, (0, 116.5, -1.2), (5.9, 6.0, 6.2)), 109.5 - y))
    d = smin(d, stand(p, 6.0, 109.0, 114.4, 0.36, 0.95), 0.6)
    d = np.minimum(d, leaf(p, 1.75, [(5.2, 119.0), (9.6, 118.0), (9.6, 103.4), (5.0, 105.6)], 0.24))
    return d


def shirt_sdf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = torso(p, 0.05) + folds(p[..., [1, 0, 2]] * 1.3, 0.28)
    d = np.maximum(d, 65.2 - y)
    # open neck: a V down the chest
    v = np.maximum(np.abs(x) - 0.36 * np.maximum(y - 103.8, 0) , -(z - 1.0))
    d = np.maximum(d, -np.maximum(v, 103.8 - y))
    d = np.maximum(d, -np.maximum(ell(p, (0, 116.5, -1.4), (5.2, 6.0, 5.3)), 110 - y))
    # placket
    plk = np.maximum(torso(p, 0.32), np.maximum(np.abs(x) - 1.05, np.maximum(y - 103.6, 65.4 - y)))
    d = np.minimum(d, np.where(z > 0, plk, 9))
    d = np.minimum(d, stand(p, 4.95, 109.0, 115.6, 0.20, 0.75))
    # clockwise from the neck: neck, shoulder, point, notch
    return np.minimum(d, leaf(p, 0.62, [(4.2, 119.0), (8.0, 119.0), (4.9, 102.4), (1.0, 107.0)], 0.13))


def leaf(p, off, pts, thick):
    """A collar leaf: a flat panel, outlined by a convex polygon (seen from the front), that lies on the chest."""
    m = mir(p)
    x, y, z = m[..., 0], m[..., 1], p[..., 2]
    d = np.abs(torso(p, off)) - thick
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        ex, ey = bx - ax, by - ay
        n = (ex * ex + ey * ey) ** 0.5
        d = np.maximum(d, ((y - ay) * ex - (x - ax) * ey) / n)
    return np.where(z > 0.5, d - 0.06, 9.0)


def stand(p, r, lo, hi, thick, open_):
    """The band of a collar around the back and sides of the neck."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2] + 1.7
    th = np.arctan2(np.abs(x), z)
    drop = 2.6 * sstep(1.9, open_, th)  # it falls towards the front
    rr = np.sqrt(x * x + z * z)
    d = np.abs(rr - r - 0.16 * (hi - y)) - thick
    d = smax(d, y - (hi - drop), 0.2)
    return np.maximum(np.maximum(d, lo - y), (open_ - th) * r)


def trousers_sdf(p):
    m = mir(p)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    leg = smin(cap(m, HIP + (0, 0, -0.2), KNEE, 7.3, 5.25), cap(m, KNEE, ANKLE + (0, 1.2, 0.2), 5.25, 4.35), 1.5)
    leg = leg + 0.16 * np.sin(0.95 * y + 0.5 * m[..., 0] + 0.7 * z) * (np.exp(-(((y - 38) / 6) ** 2)) + 1.3 * np.exp(-(((y - 12) / 4) ** 2)) + 0.4)
    leg = smax(leg, 8.6 - y, 0.5)
    pel = np.maximum(torso(p, -0.95), np.maximum(63.0 - y, y - 79.0))
    pel = smin(pel, ell(p, (0, 67.4, -0.8), (11.2, 6.0, 7.4)), 2.0)
    d = smin(leg, pel, 2.4)
    d = smax(d, -np.maximum(np.maximum(np.abs(x) - 0.02 - 0.012 * np.maximum(60 - y, 0), y - 60), -99), 0.8)
    return d


def shoe_sdf(p):
    """Upper and sole of a low white sneaker."""
    m = mir(p)
    q = m - V(ANKLE[0], 0, ANKLE[2])
    c, s = np.cos(-0.16), np.sin(-0.16)
    q = q @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    up = smin(ell(q, (0, 4.6, -1.2), (4.0, 5.0, 5.2)), ell(q, (0.1, 3.0, 8.0), (4.3, 3.3, 6.6)), 4.0)
    up = smin(up, cap(q, (0, 5.5, 0.6), (0, 4.6, 6.5), 2.9, 2.7), 2.0)
    up = smax(up, 1.3 - y, 0.2)
    up = smax(up, y - (9.0 - 0.10 * (z + 1)), 0.7)
    up = smax(up, -ell(q, (0, 9.6, -0.4), (3.0, 3.2, 3.5)), 0.4)
    up = np.minimum(up, np.maximum(cap(q, (0, 6.0, 5.6), (0, 8.6, 2.6), 1.9, 2.1), -9))
    w = interp(z, [-7.0, -4, 2, 8, 12, 15.4], [2.3, 3.3, 3.2, 4.0, 3.6, 1.2])
    sole = smax(smax(np.abs(x) - w, np.maximum(z - 14.2, -6.2 - z), 1.6), np.abs(y - 1.3) - 0.75, 0.3) - 0.45
    return up, sole, q


def hand_sdf(p, detail=True):
    """His left hand + bare forearm in the A-pose, thumb forward."""
    m = mir(p)
    u = ARM_DIR.astype(np.float32)
    n = np.array([-0.766, -0.643, 0.0], dtype=np.float32)  # out of the palm
    q = m - WRIST.astype(np.float32)
    L = np.stack([q @ u, q @ n, q[..., 2]], -1)  # along, palm normal, across (+thumb)
    d = cap(L, (-16, 0, 0), (-1.0, 0, 0), 3.05, 1.98)
    d = smin(d, rbox(L, (3.6, 0.0, 0.0), (3.7, 1.15, 2.95), 1.1), 1.4)
    d = smin(d, ell(L, (2.2, 0.55, 1.9), (2.5, 1.15, 1.3)), 1.0)
    for f in FINGERS:
        for i in range(3):
            d = smin(d, cap(L, f["p"][i], f["p"][i + 1], f["r"][i], f["r"][i + 1]), 0.42 if i == 0 else 0.12)
    # nails
    return d


def _finger(base, direc, seg, r):
    base, direc = np.array(base, float), np.array(direc, float)
    pts = [base]
    ang = 0.10
    d = direc / np.linalg.norm(direc)
    for i, s in enumerate(seg):
        c, sn = np.cos(ang), np.sin(ang)
        d = np.array([d[0] * c - d[1] * sn * 1.0, d[1] * c + d[0] * sn, d[2]])
        pts.append(pts[-1] + d * s)
    return {"p": pts, "r": r}


FINGERS = [
    _finger((6.6, 0.0, 2.15), (1, 0.03, 0.09), (3.3, 2.1, 1.6), (0.92, 0.85, 0.78, 0.66)),
    _finger((6.9, 0.0, 0.72), (1, 0.03, 0.02), (3.7, 2.4, 1.7), (0.94, 0.87, 0.80, 0.68)),
    _finger((6.7, 0.0, -0.72), (1, 0.03, -0.05), (3.4, 2.2, 1.6), (0.90, 0.83, 0.76, 0.65)),
    _finger((6.2, 0.0, -2.05), (1, 0.03, -0.13), (2.6, 1.7, 1.4), (0.80, 0.73, 0.67, 0.58)),
    _finger((1.7, 0.75, 2.1), (0.72, 0.28, 0.66), (2.6, 2.3, 1.8), (1.15, 1.0, 0.90, 0.74)),
]
FINGER_NAMES = ["Index", "Middle", "Ring", "Pinky", "Thumb"]


def hand_to_world(L):
    L = np.asarray(L, float)
    u, n = ARM_DIR, np.array([-0.766, -0.643, 0.0])
    return WRIST + L[..., 0:1] * u + L[..., 1:2] * n + L[..., 2:3] * np.array([0, 0, 1.0])


# ---------------------------------------------------------------- meshing
class GRID:
    h = 0.2


def mesh(f, lo, hi, h):
    """Marching cubes over a box; returns vertices (cm) and outward-facing triangles."""
    GRID.h = h
    ax = [np.arange(lo[i], hi[i] + h, h, dtype=np.float32) for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    out = np.empty(P.shape[:-1], dtype=np.float32)
    if f is hair_sdf:
        out = f(P)
    else:
        for i in range(0, P.shape[0], 24):
            out[i : i + 24] = f(P[i : i + 24])
    v, t, _, _ = measure.marching_cubes(out, 0.0, spacing=(h, h, h))
    return v + np.array(lo), t[:, ::-1] if _orient(v, t) < 0 else t


def _orient(v, t):
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    return np.sum(np.einsum("ij,ij->i", a, np.cross(b, c)))


def grad(f, v, e=0.05):
    g = np.zeros_like(v, dtype=np.float32)
    for i in range(3):
        o = np.zeros(3, dtype=np.float32)
        o[i] = e
        g[:, i] = f((v + o).astype(np.float32)) - f((v - o).astype(np.float32))
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)


def ao(f, v, n, reach=(0.3, 0.8, 1.8, 3.2)):
    """Cheap ambient occlusion straight from the distance field."""
    o = np.zeros(len(v), dtype=np.float32)
    w = 1.0
    for r in reach:
        o += w * np.clip((r - f((v + n * r).astype(np.float32))) / r, 0, 1)
        w *= 0.72
    return np.clip(1 - o * 0.42, 0.25, 1)


# ---------------------------------------------------------------- accessories built as swept tubes
def tube(pts, radii, seg=10, squash=None, closed=False, up=(0, 0, 1)):
    """Sweep an (elliptical) section along a polyline. Returns verts, tris."""
    pts = np.asarray(pts, float)
    n = len(pts)
    radii = np.broadcast_to(np.asarray(radii, float), (n,)) if np.ndim(radii) < 2 else np.asarray(radii, float)
    T = np.roll(pts, -1, 0) - np.roll(pts, 1, 0) if closed else np.gradient(pts, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    up = np.broadcast_to(np.asarray(up, float), pts.shape)
    N = up - np.sum(up * T, 1, keepdims=True) * T
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    B = np.cross(T, N)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    sq = 1.0 if squash is None else squash
    vs = [pts[i] + radii[i] * (np.cos(th)[:, None] * N[i] * sq + np.sin(th)[:, None] * B[i]) for i in range(n)]
    v = np.concatenate(vs)
    f = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(seg):
            l = (k + 1) % seg
            a, b, c, d = i * seg + k, i * seg + l, j * seg + l, j * seg + k
            f += [(a, b, c), (a, c, d)]
    if not closed:
        s0, s1 = len(v), len(v) + 1
        v = np.vstack([v, pts[0], pts[-1]])
        for k in range(seg):
            l = (k + 1) % seg
            f += [(s0, l, k), (s1, (n - 1) * seg + k, (n - 1) * seg + l)]
    f = np.array(f)
    if _orient(v - v.mean(0), f) < 0:
        f = f[:, ::-1]
    return v, f


LENS_C = np.array([3.62, 132.35])
LENS_W, LENS_H = 2.95, 2.05


def glasses_z(x, y=0):
    return 9.05 - 0.045 * x * x


def lens_outline(n=64, grow=0.0):
    """Rounded rectangle, slightly narrower at the bottom like his frames."""
    th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    e = 0.42
    x = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e * (LENS_W + grow)
    y = np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e * (LENS_H + grow)
    x = x * (1 + 0.035 * y / LENS_H)
    y = y + 0.10 * (x / LENS_W) * (y > 0)
    X, Y = LENS_C[0] + x, LENS_C[1] + y
    return np.stack([X, Y, glasses_z(X)], -1)


def flip_x(vf):
    v, f = vf
    return v * np.array([-1, 1, 1]), f[:, ::-1]


def merge(parts):
    vs, fs, o = [], [], 0
    for v, f in parts:
        vs.append(np.asarray(v, float))
        fs.append(np.asarray(f) + o)
        o += len(v)
    return np.concatenate(vs), np.concatenate(fs)


def glasses():
    rim = lens_outline()
    top = np.clip((rim[:, 1] - LENS_C[1]) / LENS_H, -1, 1)
    r = 0.15 + 0.085 * np.clip(top, 0, 1)
    parts = [tube(rim, r, 8, closed=True)]
    hx, hy = LENS_C[0] + LENS_W + 0.15, LENS_C[1] + 1.35
    hz = glasses_z(hx)
    parts.append(tube(_spline([(hx - 0.25, hy, hz), (hx + 0.55, hy + 0.05, hz - 0.35), (7.72, hy + 0.1, 5.2), (8.05, hy - 0.05, 0.6), (8.1, hy - 0.6, -0.9), (7.9, hy - 2.6, -2.3)], 40), np.linspace(0.27, 0.17, 40), 8, squash=0.7, up=(1, 0, 0)))
    # nose pads
    parts.append(tube(_spline([(1.05, 131.7, 8.85), (0.95, 131.2, 8.55), (0.98, 130.75, 8.5)], 8), 0.11, 6))
    parts += [flip_x(q) for q in parts]
    parts.append(tube(_spline([(-0.85, 133.05, 9.02), (0, 133.35, 9.2), (0.85, 133.05, 9.02)], 12), 0.18, 8))
    return merge(parts)


def lenses():
    o = lens_outline(48, -0.05)
    c = np.array([[LENS_C[0], LENS_C[1], glasses_z(LENS_C[0]) + 0.05]])
    v = np.vstack([o, c])
    f = np.array([(i, (i + 1) % 48, 48) for i in range(48)])
    return merge([(v, f), flip_x((v, f))])


def brows():
    """Thick, straight brows laid on the forehead surface."""
    xs = np.linspace(1.25, 6.0, 22)
    t = (xs - 1.25) / 4.75
    y = 135.95 + 0.42 * np.sin(np.pi * np.clip(t * 0.78 + 0.02, 0, 1)) - 0.55 * np.clip(t - 0.72, 0, 1) / 0.28 * 0.8
    pts = np.array([[x, yy, _surf_z(head_sdf_lite, x, yy) + 0.02] for x, yy in zip(xs, y)])
    r = 0.50 * (0.72 + 0.28 * np.sin(np.pi * np.clip(t * 1.3, 0, 1))) * (1 - 0.80 * sstep(0.45, 1.0, t)) * sstep(-0.12, 0.08, t)
    nrm = grad(head_sdf_lite, pts.astype(np.float32), 0.1)
    b = tube(pts, r, 10, squash=0.42, up=nrm)
    return merge([b, flip_x(b)])


def head_sdf_lite(p):
    return head_sdf(p, with_eyes=False)


def lash_line(side):
    """Dark line along the upper lid; it follows the blink shape."""
    yaw = np.linspace(0.03 - 0.755, 0.03 + 0.755, 26)
    u, _ = lid_edges(yaw)
    R = EYE_R + 0.36
    t = np.linspace(0, 1, 26)
    pts = EYE + R * np.stack([np.sin(yaw) * np.cos(u), np.sin(u), np.cos(yaw) * np.cos(u)], -1)
    r = 0.13 * np.sin(np.pi * np.clip(0.08 + t * 0.88, 0, 1)) ** 0.5 + 0.03 * t
    q = tube(pts, r, 6)
    return q if side > 0 else flip_x(q)
