"""地下城各地區的模型套件:小工具(遊戲座標:x 右、y 上、z 朝房間裡)。Blender 的 bmesh 做倒角,自己算遮蔽,輸出壓縮過的頂點資料。"""
import bpy, bmesh, math, random, json, base64, struct
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
tau = math.tau; pi = math.pi
def lin(h):
    o = []
    for s in (16, 8, 0):
        v = ((h >> s) & 255) / 255; o.append(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
    return o
def rot(r): return Matrix.Rotation(r[1], 3, 'Y') @ Matrix.Rotation(r[0], 3, 'X') @ Matrix.Rotation(r[2], 3, 'Z')
class Model:
    def __init__(s, name, seed=1): s.name = name; s.V = []; s.F = []; s.C = []; s.R = random.Random(seed * 977 + sum(map(ord, name))); s.col = lin(0x888888); s.gl = 0; s.sw = 0; s.jit = .12; s.stack = []; s.sm = False; s.P = []   # P:每個零件的 (起點頂點, 起點面)
    def u(s, a, b): return s.R.uniform(a, b)
    def c(s, h, glow=0, sway=0, jit=.12): s.col = lin(h); s.gl = glow; s.sw = sway; s.jit = jit; return s
    def push(s, x=0, y=0, z=0, r=(0, 0, 0), k=1): s.stack.append((Vector((x, y, z)), rot(r), k)); return s
    def pop(s): s.stack.pop(); return s
    def smooth(s, on=True): s.sm = on; return s
    def _add(s, bm, at=(0, 0, 0), r=None, sm=False):
        M = rot(r) if r else None; at = Vector(at); base = len(s.V); s.P.append((base, len(s.F))); bm.verts.ensure_lookup_table(); bm.normal_update()
        j = 1 + s.u(-s.jit, s.jit); col = [min(1, x * j) for x in s.col]
        for i, v in enumerate(bm.verts):
            p = v.co.copy(); v.index = i
            if M: p = M @ p
            p += at
            for (o, m, k) in reversed(s.stack): p = o + m @ (p * k)
            s.V.append(p); s.C.append((col, s.gl, s.sw, sm or s.sm))
        for f in bm.faces: s.F.append([base + v.index for v in f.verts])
        bm.free(); return s
    def _bev(s, bm, b, ang=.5):
        if b <= 0: return
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > ang]
        bmesh.ops.bevel(bm, geom=es, offset=b, segments=1, affect='EDGES', profile=.5)
    def box(s, x, y, z, w, h, d, b=.04, r=None, j=0, taper=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
            if taper and v.co.y > 0: v.co.x *= taper[0]; v.co.z *= taper[1]
            if j: v.co += Vector((s.u(-j, j), s.u(-j, j), s.u(-j, j)))
        s._bev(bm, min(b, w * .3, h * .3, d * .3)); return s._add(bm, (x, y, z), r)
    def brick(s, x0, x1, y0, y1, z, b, sg=1):
        """只有正面的一塊磚:正面 + 四邊斜角"""
        bm = bmesh.new(); j = lambda: s.u(-.012, .012) if b else 0
        A = [bm.verts.new((p[0] + j(), p[1] + j(), z)) for p in ((x0 + b, y0 + b), (x1 - b, y0 + b), (x1 - b, y1 - b), (x0 + b, y1 - b))]
        if b:
            O = [bm.verts.new((p[0], p[1], z - sg * b * 1.5)) for p in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
            for i in range(4): q = (O[i], O[(i + 1) % 4], A[(i + 1) % 4], A[i]); bm.faces.new(q if sg > 0 else tuple(reversed(q)))
        bm.faces.new(A if sg > 0 else list(reversed(A))); return s._add(bm)
    def leaf(s, x, y, z, k, r):
        bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-k, 0, 0), (0, -k * .6, .02), (k, 0, 0), (0, k * .6, .02), (0, 0, k * .4))]
        for i in range(4): bm.faces.new((v[i], v[(i + 1) % 4], v[4]))
        return s._add(bm, (x, y, z), r)
    def cyl(s, x, y, z, r1, r2, h, n=8, b=0, r=None, tw=0, cap=True, sx=1, sz=1):
        """底面圓心在 (x,y,z),往上 h;r = 整根繞底面圓心轉"""
        bm = bmesh.new(); a = [bm.verts.new((math.cos(i / n * tau) * r1 * sx, 0, math.sin(i / n * tau) * r1 * sz)) for i in range(n)]
        if r2 <= .001: t = [bm.verts.new((0, h, 0))]; [bm.faces.new((a[i], t[0], a[(i + 1) % n])) for i in range(n)]
        else:
            t = [bm.verts.new((math.cos(i / n * tau + tw) * r2 * sx, h, math.sin(i / n * tau + tw) * r2 * sz)) for i in range(n)]
            for i in range(n): bm.faces.new((a[i], t[i], t[(i + 1) % n], a[(i + 1) % n]))
            if cap: bm.faces.new(list(reversed(t)))
        if b:
            es = [e for e in bm.edges if all(abs(v.co.y - h) < 1e-5 for v in e.verts)]
            bmesh.ops.bevel(bm, geom=es, offset=b, segments=1, affect='EDGES', profile=.5)
        return s._add(bm, (x, y, z), r)
    def lathe(s, x, y, z, prof, n=10, r=None, sx=1, sz=1, a0=0, a1=tau, sm=False):
        bm = bmesh.new(); full = abs(a1 - a0 - tau) < 1e-6; N = n if full else n + 1; rings = []
        for (rr, h) in prof: rings.append([bm.verts.new((math.cos(a0 + i / n * (a1 - a0)) * rr * sx, h, math.sin(a0 + i / n * (a1 - a0)) * rr * sz)) for i in range(N)] if rr > 1e-4 else [bm.verts.new((0, h, 0))])
        for A, B in zip(rings, rings[1:]):
            for i in range(n):
                k = (i + 1) % N
                if len(A) == 1 and len(B) == 1: continue
                q = [A[0], B[i], B[k]] if len(A) == 1 else [A[i], B[0], A[k]] if len(B) == 1 else [A[i], B[i], B[k], A[k]]
                bm.faces.new(q)
        return s._add(bm, (x, y, z), r, sm)
    def tube(s, pts, rad, n=6, tip=True):
        bm = bmesh.new(); P = [Vector(p) for p in pts]; rad = rad if isinstance(rad, (list, tuple)) else [rad] * len(P); rings = []; up = Vector((.31, .9, .27)).normalized()
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.cross(up)
            if a.length < .05: a = d.cross(Vector((1, 0, 0)))
            a.normalize(); b = d.cross(a)
            rings.append([bm.verts.new(p + (a * math.cos(k / n * tau) + b * math.sin(k / n * tau)) * rad[i]) for k in range(n)] if rad[i] > .004 else [bm.verts.new(p)])
        for A, B in zip(rings, rings[1:]):
            for i in range(n):
                k = (i + 1) % n; q = [A[0], B[k], B[i]] if len(A) == 1 else [A[i], A[k], B[0]] if len(B) == 1 else [A[i], A[k], B[k], B[i]]; bm.faces.new(q)
        for R in (rings[0], rings[-1]):
            if len(R) > 2:
                try: bm.faces.new(R)
                except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._add(bm, sm=n > 4)
    def prism(s, poly, z0, z1, b=0, at=(0, 0, 0), r=None, taper=1):
        """xy 平面的多邊形(凹的也可以)往 z 拉厚"""
        bm = bmesh.new(); cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
        A = [bm.verts.new((p[0], p[1], z0)) for p in poly]; B = [bm.verts.new((cx + (p[0] - cx) * taper, cy + (p[1] - cy) * taper, z1)) for p in poly]; n = len(poly)
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
        f1 = bm.faces.new(list(reversed(A))); f2 = bm.faces.new(B); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if b: bmesh.ops.bevel(bm, geom=list(f2.edges), offset=b, segments=1, affect='EDGES', profile=.5)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); return s._add(bm, at, r)
    def rock(s, x, y, z, rr, sx=1, sy=1, sz=1, j=.18, r=None, sub=1, flat=True):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts: k = 1 + s.u(-j, j); v.co = Vector((v.co.x * rr * sx * k, v.co.y * rr * sy * k, v.co.z * rr * sz * k))
        if flat:
            for v in bm.verts: v.co.y = max(v.co.y, -rr * sy * .45)
        return s._add(bm, (x, y, z), r or (0, s.u(0, 6), 0), sm=j <= .1)
    def dome(s, x, y, z, rr, h, n=10, k=3, under=.0, r=None, lip=0):
        prof = [(rr * .25, under), (rr * .96, under)] if under else []
        prof += [(rr * math.cos(i / k * pi / 2), h * math.sin(i / k * pi / 2)) for i in range(k)] + [(0, h)]
        if lip: prof = [(rr * .9, -lip)] + prof
        return s.lathe(x, y, z, prof, n, r, sm=True)
    def crystal(s, x, y, z, rr, h, r=None, n=6, tip=.28):
        bm = bmesh.new(); w = s.u(0, 1); A = [bm.verts.new((math.cos(i / n * tau + w) * rr * .72, 0, math.sin(i / n * tau + w) * rr * .72)) for i in range(n)]
        B = [bm.verts.new((math.cos(i / n * tau + w) * rr, h * (1 - tip) * (1 + (i % 2) * .06), math.sin(i / n * tau + w) * rr)) for i in range(n)]; t = bm.verts.new((rr * .15, h, -rr * .1))
        for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n])); bm.faces.new((B[i], t, B[(i + 1) % n]))
        return s._add(bm, (x, y, z), r)
    def ring(s, x, y, z, R, t, ax='z', a0=0, a1=tau, n=24, k=5, flat=1, r=None):
        full = abs(a1 - a0 - tau) < 1e-6; bm = bmesh.new(); rs = []
        for i in range(n if full else n + 1):
            a = a0 + (a1 - a0) * i / n; rs.append([])
            for q in range(k):
                b = q / k * tau; d = R + math.cos(b) * t; h = math.sin(b) * t * flat; p = (math.cos(a) * d, math.sin(a) * d, h) if ax == 'z' else (math.cos(a) * d, h, -math.sin(a) * d) if ax == 'y' else (h, math.sin(a) * d, -math.cos(a) * d)
                rs[-1].append(bm.verts.new(p))
        N = len(rs)
        for i in range(n):
            A = rs[i]; B = rs[(i + 1) % N]
            for q in range(k): bm.faces.new((A[q], B[q], B[(q + 1) % k], A[(q + 1) % k]))
        if not full: bm.faces.new(rs[0]); bm.faces.new(rs[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._add(bm, (x, y, z), r, True)
    def gear(s, x, y, z, R, th, teeth=10, hole=.0, ax='z', r=None, b=.02):
        poly = []
        for i in range(teeth):
            a = i / teeth * tau; w = tau / teeth
            for (k, rr) in ((-.28, .84), (-.18, 1), (.18, 1), (.28, .84)): poly.append((math.cos(a + k * w) * R * rr, math.sin(a + k * w) * R * rr))
        rr = {'z': (0, 0, 0), 'y': (-pi / 2, 0, 0), 'x': (0, pi / 2, 0)}[ax]; s.prism(poly, -th / 2, th / 2, b, (x, y, z), r or rr); return s
    def arch(s, x, y, w, rise, th, d, n=9, z=0, key=1.2, alt=None, b=.04, pointed=False, j=.01):
        """拱石:半寬 w,從 y 起拱,拱高 rise"""
        c0 = s.col
        if pointed:
            seg = []; R = (w * w + rise * rise) / (2 * w); a1 = math.asin(min(1, rise / R))
            m = n // 2
            for sg in (-1, 1):
                for i in range(m):
                    a = (i + .5) / m * a1; px = sg * (w - R + math.cos(a) * (R + th / 2)); py = math.sin(a) * (R + th / 2); s.col = lin(alt) if alt and i % 2 else c0
                    s.box(x + px, y + py, z, th, a1 / m * (R + th / 2) * 1.02, d, b, (0, 0, sg * a), j)
            s.col = c0; return s
        R = (w * w + rise * rise) / (2 * rise); cy = y + rise - R; a0 = math.asin(min(1, w / R)); a0 = a0 if rise <= w else pi - a0
        for i in range(n):
            a = -a0 + (i + .5) * 2 * a0 / n; k = i == n // 2 and n % 2; s.col = lin(alt) if alt and i % 2 else c0
            s.box(x + math.sin(a) * (R + th / 2), cy + math.cos(a) * (R + th / 2), z, 2 * a0 / n * (R + th / 2) * .96 * (1.1 if k else 1), th * (key if k else 1), d * (1.12 if k else 1), b, (0, 0, -a), j)
        s.col = c0; return s
    def bricks(s, L, H, d, z=0, y=0, rows=4, wmin=.5, wmax=1.0, alt=None, b=.035, skip=0, x=0, both=False):
        h = H / rows; c0 = s.col
        for q in range(rows):
            u = -L / 2 - (s.u(.1, .45) if q % 2 else 0)
            while u < L / 2 - .02:
                w = s.u(wmin, wmax); a = max(u, -L / 2); e = min(u + w, L / 2)
                if L / 2 - e < .15: e = L / 2
                if e - a > .06 and not (skip and s.u(0, 1) < skip): s.col = lin(s.R.choice(alt)) if alt and s.u(0, 1) < .35 else c0; s.brick(x + a + .015, x + e - .015, y + q * h + .015, y + (q + 1) * h - .015, z + d / 2 + s.u(-.03, .03), b * 1.2)
                if both: s.brick(x + a + .015, x + e - .015, y + q * h + .015, y + (q + 1) * h - .015, z - d / 2 + s.u(-.03, .03), b * 1.2, -1)
                u = e if e >= L / 2 else u + w
        s.col = c0
        s.gl, g0 = 0, s.gl; s.col = [k * .35 for k in c0]; s.brick(x - L / 2, x + L / 2, y, y + H, z + d / 2 - .07, 0)
        if both: s.brick(x - L / 2, x + L / 2, y, y + H, z - d / 2 + .07, 0, -1)
        s.gl = g0; s.col = c0; return s
    def candle(s, x, y, z, h=.22, r=.05, c=0xe8dcc0): s.c(c, .08).cyl(x, y, z, r * 1.1, r, h, 6); return s.c(0xffc070, 1).cyl(x, y + h, z, r * .5, 0, .14, 5)
    # ---------- 收尾:遮蔽、磨亮的邊、打包 ----------
    def done(s, ao=1, ground=True, dead=None):
        if s.name in ('wall', 'wallB') and not dead: dead = lambda n, c: n.z < -.6 or (c.z < -.2 and n.y < .5)
        F = [f for f in s.F]; V = s.V
        # 小零件(小於 20 公分、面又多、不發光)標成「細節」,排到最後;中、低畫質只畫前面的
        small = set(); ends = s.P[1:] + [(len(V), len(F))]
        for (v0, f0), (v1, f1) in zip(s.P, ends):
            if v1 <= v0 or s.C[v0][1] > .5: continue
            q = V[v0:v1]; sz = max(max(p[i] for p in q) - min(p[i] for p in q) for i in range(3)); nt = sum(len(f) - 2 for f in F[f0:f1])
            if (sz < .2 and nt >= 8) or (sz < .12 and nt >= 5): small.update(range(v0, v1))
        def nrm(f):
            n = Vector((0, 0, 0))
            for i in range(len(f)): a = V[f[i]]; b = V[f[(i + 1) % len(f)]]; n += a.cross(b)
            return n.normalized() if n.length > 1e-12 else Vector((0, 1, 0))
        N = [nrm(f) for f in F]
        keep = [i for i, f in enumerate(F) if not (ground and N[i].y < -.9 and max(V[v].y for v in f) < .06) and not (dead and dead(N[i], sum((V[v] for v in f), Vector()) / len(f)))]
        F = [F[i] for i in keep]; N = [N[i] for i in keep]
        vn = [Vector((0, 0, 0)) for _ in V]; nb = [set() for _ in V]
        for f, n in zip(F, N):
            for i, v in enumerate(f): vn[v] += n; nb[v].add(f[i - 1]); nb[v].add(f[(i + 1) % len(f)])
        bvh = BVHTree.FromPolygons(V, F); dirs = []
        for i in range(28): y = 1 - (i + .5) / 28; r = math.sqrt(1 - y * y); a = i * 2.39996; dirs.append((math.cos(a) * r, y, math.sin(a) * r))
        out = []; used = sorted({v for f in F for v in f}, key=lambda v: (v in small, v)); F.sort(key=lambda f: f[0] in small); s.nB = sum(1 for v in used if v not in small); s.tB = sum(len(f) - 2 for f in F if f[0] not in small) * 3; ix = {v: i for i, v in enumerate(used)}
        for v in used:
            n = vn[v].normalized() if vn[v].length > 1e-9 else Vector((0, 1, 0)); t = n.cross(Vector((0, 1, 0)) if abs(n.y) < .9 else Vector((1, 0, 0))).normalized(); b = n.cross(t); hit = 0; o = V[v] + n * .012
            for d in dirs:
                w = t * d[0] + n * d[1] + b * d[2]; h = bvh.ray_cast(o, w, 1.1)
                if h[0] is not None: hit += 1 - h[3] / 1.1 * .7
                elif ground and w.y < -.05 and -o.y / w.y < .9: hit += .55
            a = 1 - hit / 28 * ao; cv = 0
            if nb[v]: cv = sum(((V[v] - V[k]).normalized().dot(n) if (V[v] - V[k]).length > 1e-6 else 0) for k in nb[v]) / len(nb[v])
            k = max(.2, a) * (1 + max(-.15, min(.32, cv * .55))); (c, g, sw, sm) = s.C[v]
            if g > .5: k = max(k, .85)
            out.append((V[v], n, [min(1, x * k) for x in c], g, sw, sm))
        T = []
        for f in F:
            for i in range(1, len(f) - 1): T += [ix[f[0]], ix[f[i]], ix[f[i + 1]]]
        s.out = out; s.tri = T; return s
def pack(models, path, region):
    """一塊 base64:每個模型 位置 int16×3、法線 int8×3、顏色 u8×3、發光 u8、擺動 u8、索引 u16"""
    meta = {}; blob = bytearray()
    for m in models:
        P = [v[0] for v in m.out]; mx = max(max(abs(c) for c in p) for p in P) or 1; q = 32000 / mx; n = len(P)
        assert n < 65535
        while len(blob) % 2: blob.append(0)
        meta[m.name] = [len(blob), n, len(m.tri), round(1 / q, 9), m.nB, m.tB]
        for p in P: blob += struct.pack('<3h', *[int(round(c * q)) for c in p])
        for t in m.tri: blob += struct.pack('<H', t)
        g = lambda x: int(round(255 * (max(0, min(1, x)) ** .5)))
        for (p, nn, c, gl, sw, sm) in m.out: blob += struct.pack('<3b3B2B', *[int(round(max(-1, min(1, a)) * 127)) for a in nn], g(c[0]), g(c[1]), g(c[2]), int(gl * 255), int(min(1, sw) * 127) + (128 if sm else 0))
    s = '/* 地下城地區模型:%s(tools/blender/dungeon-regions.py 產生,不要手改) */\n(window.ARC_REGION_DATA = window.ARC_REGION_DATA || {})[%s] = { m: %s, b: "%s" };\n' % (region, json.dumps(region), json.dumps(meta, separators=(',', ':')), base64.b64encode(bytes(blob)).decode())
    open(path, 'w').write(s); return meta, len(s)
