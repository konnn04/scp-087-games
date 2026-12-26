# Sculpts the woman on landing 18 inside Blender and writes assets/ghost.bin for the game.
# Run from Blender's text editor / console:  exec(open(r"<repo>/tools/ghost.py").read(), {"REPO": r"<repo>"})
import bpy, numpy as np, struct, os, time, math
REPO = globals().get("REPO") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(87)
A = lambda *v: np.array(v, dtype=np.float64)

# ── signed distance modeller (x right, y up, z towards the viewer; metres; origin = centre of the head) ──
class Sdf:
    def __init__(s): s.ops = []; s.warp = None; s.tint = None
    def add(s, f, col, k): s.ops.append((f, np.array(col), k)); return s
    def ell(s, c, r, col, k):
        c, r = A(*c), A(*r); m = r.min()
        def f(P):
            q = P - c; a = np.sqrt(((q / r) ** 2).sum(1)); g = np.sqrt(((q / r ** 2) ** 2).sum(1))
            return np.where(g < 1e-6, -m, a * (a - 1) / np.maximum(g, 1e-9))
        return s.add(f, col, k)
    def cap(s, a, b, r1, r2, col, k):
        a, b = A(*a), A(*b); ba = b - a; l = max(1e-12, ba @ ba)
        def f(P):
            q = P - a; h = np.clip(q @ ba / l, 0, 1)
            return np.sqrt(((q - h[:, None] * ba) ** 2).sum(1)) - (r1 + (r2 - r1) * h)
        return s.add(f, col, k)
    def eval(s, P, col=False, act=None):
        d = np.full(len(P), 1e3); C = np.zeros((len(P), 3)) if col else None
        for i, (f, c, k) in enumerate(s.ops):
            if act is not None and not act[i]: continue
            e = f(P)
            if k >= 0:
                k = k or 1e-5; h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h)
            else:
                k = -k; h = np.clip(0.5 - 0.5 * (d + e) / k, 0, 1); d = d + (-e - d) * h + k * h * (1 - h)
            if col: C += (c - C) * h[:, None]
        if s.warp is not None: d = d + s.warp(P)
        if col and s.tint is not None: C = s.tint(P, C)
        return (d, C) if col else d
    def active(s, c, r):  # which ops matter inside each ball of radius r
        E = np.array([f(c) for f, _, _ in s.ops]); return np.abs(E) < 1e9 if r is None else E

    def mesh(s, lo, hi, h):
        lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1; B = 8; D = np.ones(n, dtype=np.float32)
        bi = np.stack(np.meshgrid(*[np.arange(0, m, B) for m in n], indexing="ij"), -1).reshape(-1, 3)
        cen = lo + (bi + B / 2) * h; R = B * h * 0.9; dc = s.eval(cen); E = np.array([f(cen) for f, _, _ in s.ops]); ks = np.array([abs(k) for _, _, k in s.ops])
        for j, b in enumerate(bi):
            e = np.minimum(b + B, n); sl = tuple(slice(b[i], e[i]) for i in range(3))
            if abs(dc[j]) > R * 1.8: D[sl] = dc[j]; continue
            act = E[:, j] < abs(dc[j]) + 2.6 * R + ks
            g = np.stack(np.meshgrid(*[np.arange(b[i], e[i]) for i in range(3)], indexing="ij"), -1); D[sl] = s.eval(lo + g.reshape(-1, 3) * h, act=act).reshape(g.shape[:3])
        # surface nets
        nx, ny, nz = n; ins = D < 0; cn = np.zeros((nx - 1, ny - 1, nz - 1), dtype=np.int8)
        cor = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]; at = lambda M, o: M[o[0]:nx - 1 + o[0], o[1]:ny - 1 + o[1], o[2]:nz - 1 + o[2]]
        for o in cor: cn += at(ins, o)
        cells = np.argwhere((cn > 0) & (cn < 8)); idx = np.full(cn.shape, -1, dtype=np.int64); idx[tuple(cells.T)] = np.arange(len(cells))
        S = np.zeros((len(cells), 3)); W = np.zeros(len(cells)); val = {o: D[tuple((cells + o).T)] for o in cor}
        for o in cor:
            for ax in range(3):
                if o[ax]: continue
                q = list(o); q[ax] = 1; q = tuple(q); a, b = val[o], val[q]; m = (a < 0) != (b < 0); t = np.where(m, a / np.where(m, a - b, 1), 0); p = np.tile(A(*o), (len(cells), 1)); p[:, ax] = t; S += p * m[:, None]; W += m
        V = lo + (cells + S / W[:, None]) * h; F = []
        for ax in range(3):
            u, w = (ax + 1) % 3, (ax + 2) % 3; a = [slice(1, m - 1) for m in n]; a[ax] = slice(0, n[ax] - 1); b = list(a); b[ax] = slice(1, n[ax]); A0 = ins[tuple(a)]; A1 = ins[tuple(b)]
            e = np.argwhere(A0 != A1); off = np.array([1, 1, 1]); off[ax] = 0; e = e + off; sg = ins[tuple(e.T)]; du = np.zeros(3, int); du[u] = 1; dw = np.zeros(3, int); dw[w] = 1
            q = np.stack([idx[tuple(x.T)] for x in (e, e - du, e - du - dw, e - dw)], 1); q[~sg] = q[~sg][:, ::-1]; F.append(q[(q >= 0).all(1)])
        F = np.concatenate(F); N = np.zeros_like(V); ep = h * 0.7; d0, C = s.eval_chunks(V, True)
        for ax in range(3): o = np.zeros(3); o[ax] = ep; N[:, ax] = s.eval_chunks(V + o) - s.eval_chunks(V - o)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; ao = np.ones(len(V))
        for r, w in ((h * 3, 0.45), (h * 9, 0.4), (0.03, 0.3)): ao -= w * (1 - np.clip(s.eval_chunks(V + N * r) / r, 0, 1))
        return V, F, C * np.clip(ao, 0.1, 1)[:, None], N
    def eval_chunks(s, P, col=False, m=60000):
        R = [s.eval(P[i:i + m], col) for i in range(0, len(P), m)]
        return (np.concatenate([r[0] for r in R]), np.concatenate([r[1] for r in R])) if col else np.concatenate(R)

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SK, SOCK, LIP, GUM, TOOTH, NAIL = (.66, .63, .57), (.20, .085, .08), (.22, .075, .065), (.16, .02, .018), (.70, .56, .28), (.12, .09, .07)

# ── head, jaw torn open, both hands clawing at it ──
s = Sdf()
s.ell((0, .038, -.022), (.073, .092, .09), SK, 0).ell((0, -.006, .012), (.056, .06, .061), SK, .03)
s.ell((0, -.084, .014), (.055, .094, .050), SK, .03)
for x in (-1, 1):
    s.cap((x * .05, -.03, .0), (x * .031, -.155, .034), .0155, .013, SK, .022)
    s.ell((x * .046, -.013, .042), (.021, .0115, .019), SK, .02).ell((x * .032, .036, .058), (.024, .0085, .013), SK, .022)
    s.ell((x * .072, -.070, .052), (.013, .034, .020), SK, -.022).ell((x * .078, .034, .040), (.011, .020, .020), SK, -.018)
s.cap((-.02, -.166, .044), (.02, -.166, .044), .0165, .0165, SK, .02)
s.cap((0, .014, .066), (0, -.021, .083), .0062, .0092, SK, .014)
for x in (-1, 1):
    s.ell((x * .0105, -.024, .0745), (.0076, .0068, .0095), SK, .008).ell((x * .0305, .011, .096), (.0245, .0205, .034), SOCK, -.017)
    s.ell((x * .0305, .008, .0535), (.0204, .0196, .0180), (.30, .15, .135), .007)
    s.ell((x * .0055, -.0315, .084), (.0034, .0046, .008), GUM, -.003)
    s.ell((x * .0305, .008, .0672), (.0142, .0108, .014), SOCK, -.003)                       # torn-wide lids; the eyeball is its own mesh
MY, MW, MH = -.099, .0335, .0585
mz = lambda y: .0655 - .06 * np.clip(-.04 - y, 0, .12) - 0 * y
s.ell((0, MY, .078), (MW, MH, .098), GUM, -.007)
def lip(P):
    q = np.hypot(P[:, 0] / MW, (P[:, 1] - MY) / MH); a = np.arctan2(P[:, 1] - MY, P[:, 0]); r = .0036 + .0007 * np.sin(a * 31) + .0005 * np.sin(a * 53 + 1)
    return np.hypot((q - 1) * .040, P[:, 2] - mz(P[:, 1]) + .16 * np.abs(P[:, 0])) - r
s.add(lip, LIP, .005)
s.ell((0, -.140, .024), (.0155, .018, .026), (.24, .05, .045), .006)
for up, cnt in ((1, 12), (-1, 11)):
    for i in range(cnt):
        t = math.radians(16 + 148 * (i + .5) / cnt) * up; x, y = MW * .93 * math.cos(t), MY + MH * .95 * math.sin(t); mid = 1 - abs(i - (cnt - 1) / 2) / (cnt / 2)
        L = (.0150 + .0095 * mid) * rng.uniform(.78, 1.25); z = float(mz(np.array([y]))[0]) - .16 * abs(x) - .0030; d = A(-x * .22 + rng.uniform(-.0025, .0025), -up * L, rng.uniform(-.001, .0045)); a = A(x, y, z)
        s.ell(a, (.0048, .0052, .0048), (.30, .07, .06), .003); w = rng.uniform(.0034, .0043); s.cap(a, a + d * .55, w, w * .82, np.array(TOOTH) * rng.uniform(.75, 1.08), .0008).cap(a + d * .5, a + d, w * .82, .0006, np.array(TOOTH) * rng.uniform(.8, 1.1), .0008)
s.cap((0, -.09, -.035), (0, -.27, -.05), .040, .046, SK, .02)
for x in (-1, 1): s.cap((x * .036, -.10, -.02), (x * .014, -.285, .004), .0065, .0075, SK, .012)

O = A(0, .02, -.02)
def finger(K, T, r=1.0, arch=.016):
    K, T = A(*K), A(*T); out = (K + T) / 2 - O; out /= np.linalg.norm(out); a = K + (T - K) * .42 + out * arch; b = K + (T - K) * .76 + out * arch * .8; tip = (T - b) / np.linalg.norm(T - b)
    s.cap(K, a, .0066 * r, .0049 * r, SK, .0012).cap(a, b, .0052 * r, .0042 * r, SK, .003).cap(b, T, .0047 * r, .0034 * r, SK, .003)
    s.ell(K, (.0088 * r,) * 3, SK, .004).ell(a, (.0073 * r,) * 3, SK, .003).ell(b, (.0061 * r,) * 3, SK, .003); s.cap(T - tip * .004 + out * .001, T + tip * .0125 - out * .002, .0030 * r, .0006, NAIL, .001)
def hand(side, wrist, palm, knuckles, tips, thumb):
    W, M = A(*wrist), A(*palm); s.cap(W, W + (M - W) * .35, .0145, .0135, SK, .004)
    for K, T in zip(knuckles, tips): s.cap(W + (M - W) * .22, K, .0098, .0076, SK, .006); finger(K, T)
    for i in range(3): s.cap((A(*knuckles[i]) + M) / 2, (A(*knuckles[i + 1]) + M) / 2, .0075, .0075, SK, .008)
    s.cap(W + (M - W) * .15, thumb[0], .0105, .0078, SK, .008); finger(thumb[0], thumb[1], 1.12, .009)
hand(1, (.112, -.150, .074), (.101, -.065, .068), [(.082, -.026, .080), (.094, -.018, .064), (.099, -.018, .044), (.097, -.026, .024)], [(.026, .066, .083), (.047, .081, .067), (.066, .079, .040), (.077, .058, .008)], ((.084, -.082, .086), (.040, -.030, .076)))
hand(-1, (-.128, -.140, .092), (-.113, -.052, .088), [(-.092, -.012, .094), (-.106, -.004, .084), (-.114, -.006, .066), (-.114, -.016, .048)], [(-.036, .052, .083), (-.072, .098, .088), (-.107, .110, .070), (-.122, .092, .034)], ((-.094, -.070, .100), (-.047, -.034, .073)))
for x, w, e in ((1, (.112, -.150, .074), (.205, -.40, .10)), (-1, (-.128, -.140, .092), (-.225, -.395, .115))):
    w, e = A(*w), A(*e); q = A(x * .007, 0, .004); s.cap(w + q, e + q, .0098, .0155, SK, .006).cap(w - q, e - q, .0098, .0165, SK, .008); s.ell(e, (.022, .022, .022), SK, .012)

def head_warp(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; X = P[:, 0]; front = ss(.0, .035, z)
    onface = ss(.078, .066, np.hypot(X, z * .75 + .008)) * front * (x < .075)
    d = .0009 * np.sin((y + 2.2 * X * X + .002 * np.sin(X * 95)) * 2 * np.pi / .0088) * ss(.044, .056, y) * ss(.105, .085, y)
    d = d + .0010 * np.sin(x * 2 * np.pi / .0075) * ss(.016, .004, x) * ss(.018, .03, y) * ss(.056, .042, y)
    r = np.hypot(x - .0305, (y - .008) * 1.1); d = d + .0011 * np.sin((r + .0012 * np.sin(np.arctan2(y, x - .03) * 5)) * 2 * np.pi / .0046) * ss(.0165, .019, r) * ss(.036, .024, r) * ss(.02, -.006, y)
    q = np.hypot(X / MW, (y - MY) / MH); d = d + .0013 * np.sin((q - .25 * y / .05) * 2 * np.pi / .17 + 1.2 * np.sin(y * 70)) * ss(1.12, 1.25, q) * ss(2.3, 1.6, q) * ss(-.018, -.035, y)
    return d * onface + .00035 * np.sin(P @ A(410, 90, 230)) * np.sin(P @ A(-130, 380, 170)) * np.sin(P @ A(90, -210, 430))
s.warp = head_warp
def nz(P, f, a): return .5 + .5 * np.sin(P @ A(f, f * .37, -f * .61) + a + 1.7 * np.sin(P @ A(-f * .43, f * .83, f * .29) + a * 2)) * np.sin(P @ A(f * .21, -f * .77, f * .9) + a * 3)
def skin_tint(P, C):  # dead skin: green-grey patches, bruised round the eyes and knuckles, thin dark veins, dirt under everything
    a, b, c = nz(P, 62, 0), nz(P, 171, 1.3), nz(P, 420, 2.1); v = ss(.985, 1.0, 1 - np.abs(np.sin(P @ A(47, 88, 20) + 2.6 * np.sin(P @ A(70, -31, 55)) + 1.1 * np.sin(P @ A(-150, 120, 90)))) * .16)
    pale = ss(.35, .6, C.sum(1) / 3)[:, None]; m = (.60 + .26 * a + .16 * b + .10 * c)[:, None] * (1 - .42 * v[:, None] * A(1.0, .75, .7)); r = np.hypot(np.abs(P[:, 0]) - .0305, P[:, 1] - .004); eye = (ss(.050, .020, r) * (P[:, 2] > .02))[:, None]
    q = np.hypot(P[:, 0] / MW, (P[:, 1] - MY) / MH); C = C * (1 - ss(1.12, .98, q) * (1 - .06 - .94 * ss(.018, .060, P[:, 2])))[:, None]; C = C * (1 - .93 * np.maximum(ss(.080, .100, P[:, 1] + .03 * np.abs(P[:, 0]) / .07 + .006 * np.sin(P[:, 0] * 900)), ss(.012, -.004, P[:, 2]) * (P[:, 1] > -.03) * (np.abs(P[:, 0]) < .08)))[:, None]
    return C * (1 - pale + pale * m * (A(.93, 1.0, .92) * (1 - eye) + A(.74, .50, .50) * eye))
s.tint = skin_tint

# ── nightgown, shoulders: everything below is mostly dark ──
g = Sdf(); CL = (.50, .48, .43)
g.cap((-.135, -.335, -.05), (.135, -.335, -.05), .044, .044, CL, 0).cap((0, -.33, -.045), (0, -.72, -.035), .098, .088, CL, .05)
for x in (-1, 1): g.cap((x * .15, -.335, -.05), (x * .222, -.405, .09), .042, .050, CL, .03)
def skirt(P):
    y = P[:, 1]; t = np.clip((-.62 - y) / .95, 0, 1); a = np.arctan2(P[:, 0], P[:, 2] + .035); r = .095 + .16 * t ** .8 + (.004 + .02 * t) * np.sin(a * 9 + y * 5) + .008 * t * np.sin(a * 21 - y * 9)
    return np.maximum((np.hypot(P[:, 0], (P[:, 2] + .035) * 1.15) - r) * .75, np.maximum(y + .58, -1.56 + .04 * np.sin(a * 13) - y))
g.add(skirt, CL, .05); g.ell((0, -.27, -.02), (.088, .075, .09), CL, -.012)
g.tint = lambda P, C: C * (.45 + .4 * nz(P, 9, 0) * nz(P, 23, 1) + .3 * nz(P, 61, 2))[:, None] * (1 - .5 * ss(-1.1, -1.55, P[:, 1]))[:, None]
g.warp = lambda P: .0022 * np.sin(P[:, 1] * 70 + 3 * np.sin(P[:, 0] * 19) + P[:, 2] * 30) * np.sin(P[:, 0] * 31 + P[:, 1] * 9)

def simplify(name, V, F, C, tris):
    me = bpy.data.meshes.new(name); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], F.tolist()); me.update()
    at = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); COL.objects.link(ob); m = ob.modifiers.new("d", "DECIMATE"); n = len(F) * 2
    m.ratio = min(1, tris / n); m.use_collapse_triangulate = True; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); nm = bpy.data.meshes.new_from_object(ev); ob.modifiers.clear(); ob.data = nm; bpy.data.meshes.remove(me); nm.name = name
    nm.shade_smooth(); ob.data.materials.append(MAT); return ob

def hair():
    V, F, C = [], [], []
    def lock(path, w0, seed):
        path = np.array(path); n = len(path); base = len(V); q = np.random.default_rng(seed)
        for i, p in enumerate(path):
            t = i / (n - 1); d = path[min(n - 1, i + 1)] - path[max(0, i - 1)]; d /= np.linalg.norm(d) + 1e-9; o = p - A(0, p[1], -.02); o /= np.linalg.norm(o) + 1e-9; sd = np.cross(d, o); sd /= np.linalg.norm(sd) + 1e-9; w = w0 * (1 - t) ** .55 * (.55 + .45 * min(1, t * 8)) + .0004
            for a in range(5): an = a / 5 * 2 * np.pi; V.append(p + sd * math.cos(an) * w + o * math.sin(an) * w * .42); k = .017 + .022 * q.random(); C.append((k, k * .86, k * .8))
        for i in range(n - 1):
            for a in range(5): b = base + i * 5; F.append((b + a, b + (a + 1) % 5, b + 5 + (a + 1) % 5, b + 5 + a))
    N = 430
    for i in range(N):
        side = 1 if i % 2 else -1; u = rng.random(); az = side * (.40 + 2.65 * u ** .95); ph = rng.uniform(-.1, .75)   # azimuth from the front, along a centre parting
        r = A(math.sin(az) * .076, 0, math.cos(az) * .094 - .022); pts = []; top = A(side * rng.uniform(-.005, .006), .131 + rng.uniform(0, .006), .050 - .115 * u); L = rng.uniform(.30, .68); w1, w2 = rng.uniform(0, 6.3, 2)
        face = abs(az) < 1.25; swing = (1.02 if not face else .080 / max(.03, abs(r[0])))
        for j in range(16):
            t = j / 15
            if t < .3: q = t / .3; e = math.sin(q * math.pi / 2); p = A(top[0] + (r[0] * swing - top[0]) * e, .134 - .10 * (1 - math.cos(q * math.pi / 2)), top[2] + (r[2] * (.80 if face else 1) - top[2]) * e)
            else: q = (t - .3) / .7; p = A(r[0] * swing * (1 + .12 * q), .034 - L * q, r[2] * (.80 if face else 1) * (1 - q) + (-.03 if not face else .012) * q)
            p = p + A(math.sin(w1 + t * 9), 0, math.sin(w2 + t * 8)) * rng.uniform(.004, .013) * t + A(r[0], 0, r[2] + .02) * ph * .14; pts.append(p)
        lock(pts, rng.uniform(.0022, .0072), i)
    for i, (x0, x1, y1) in enumerate(((.008, .043, -.10), (-.012, -.050, -.21), (-.004, -.013, -.02), (.014, .060, -.24), (-.016, -.062, -.13))):  # wet strands over the face
        lock([A(x0 + (x1 - x0) * t + .003 * math.sin(t * 7 + i), .125 + (y1 - .125) * t, .055 + .040 * math.sin(min(1, t * 2.2) * 1.5) - .006 * t + .004 * math.sin(t * 5 + i)) for t in np.linspace(0, 1, 16)], .0011, 900 + i)
    return np.array(V), np.array(F), np.array(C)

T0 = time.time(); COL = bpy.data.collections.get("Ghost")
if COL:
    for o in list(COL.objects): bpy.data.objects.remove(o, do_unlink=True)
else: COL = bpy.data.collections.new("Ghost"); bpy.context.scene.collection.children.link(COL)
MAT = bpy.data.materials.get("GhostSkin") or bpy.data.materials.new("GhostSkin"); MAT.use_nodes = True; nt = MAT.node_tree; bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); bs.inputs["Roughness"].default_value = .5
if not any(n.type == "VERTEX_COLOR" for n in nt.nodes): vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"; nt.links.new(vc.outputs["Color"], bs.inputs["Base Color"])
H = globals().get("RES", .00115); parts = []
v, f, c, _ = s.mesh((-.262, -.44, -.13), (.245, .15, .14), H); print("skin", len(v), "%.1fs" % (time.time() - T0)); parts.append(simplify("skin", v, f, c, 88000))
v, f, c, _ = g.mesh((-.36, -1.62, -.34), (.36, -.25, .28), .007); print("gown", len(v)); parts.append(simplify("gown", v, f, c, 9000))
v, f, c = hair(); print("hair", len(v)); parts.append(simplify("hair", v, f, c, 10 ** 9))
em = bpy.data.materials.get("GhostEye") or bpy.data.materials.new("GhostEye"); em.use_nodes = True; e = next(n for n in em.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); e.inputs["Base Color"].default_value = (.9, .9, .86, 1); e.inputs["Emission Color"].default_value = (1, 1, .95, 1); e.inputs["Emission Strength"].default_value = .6
for x in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.0158, location=(x * .0305, -.0535, .008)); o = bpy.context.object; o.name = "eye"; o.data.shade_smooth(); o.data.materials.append(em); [k.objects.unlink(o) for k in list(o.users_collection)]; COL.objects.link(o)

# ── write: per part  name, counts, bounds, positions u16, normals i8, colours u8 (sRGB-ish sqrt), indices u32→u16 when they fit ──
out = [struct.pack("<I", len(parts))]
for o in parts:
    me = o.data; me.calc_loop_triangles(); n = len(me.vertices); P = np.empty(n * 3); me.vertices.foreach_get("co", P); P = P.reshape(-1, 3); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); N = np.empty(n * 3); me.vertex_normals.foreach_get("vector", N); N = N.reshape(-1, 3); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)
    C = np.empty(n * 4); me.color_attributes["Col"].data.foreach_get("color", C); C = np.sqrt(np.clip(C.reshape(-1, 4)[:, :3], 0, 1)); I = np.empty(len(me.loop_triangles) * 3, dtype=np.int32); me.loop_triangles.foreach_get("vertices", I)
    lo, hi = P.min(0), P.max(0); wide = n > 65535; out.append(struct.pack("<8sIII6f", o.name.encode(), n, len(I), int(wide), *lo, *hi))
    for b in (np.round((P - lo) / (hi - lo) * 65535).astype("<u2").tobytes(), np.round(N * 127).astype("i1").tobytes(), np.round(C * 255).astype("u1").tobytes(), I.astype("<u4" if wide else "<u2").tobytes()): out.append(b + b"\0" * (-len(b) % 4))
    print(o.name, n, "verts", len(I) // 3, "tris")
data = b"".join(out); open(os.path.join(REPO, "assets", "ghost.bin"), "wb").write(data); print("ghost.bin", len(data) // 1024, "KB", "%.1fs" % (time.time() - T0))
