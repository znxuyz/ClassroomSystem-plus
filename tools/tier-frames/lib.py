"""SVG drawing helpers for round, theme-object avatar frames (240x240 box, face r=66)."""
import math

CX = CY = 120.0
FACE_R = 66.0


def P(r, deg, cx=CX, cy=CY):
    a = math.radians(deg)
    return (cx + r * math.cos(a), cy - r * math.sin(a))


def f(v):
    return f"{v:.1f}".rstrip('0').rstrip('.')


def cr_path(pts, closed=True, tension=1.0):
    """Catmull-Rom spline through pts -> cubic bezier path."""
    n = len(pts)
    if n < 2:
        return ''
    d = [f"M{f(pts[0][0])},{f(pts[0][1])}"]
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[0]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else pts[-1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6 * tension, p1[1] + (p2[1] - p0[1]) / 6 * tension)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6 * tension, p2[1] - (p3[1] - p1[1]) / 6 * tension)
        d.append(f"C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}")
    if closed:
        d.append('Z')
    return ''.join(d)


def strand(a0, a1, r_fn, w_fn, n=90, cx=CX, cy=CY):
    """Ribbon following the ring from angle a0 to a1 (degrees, ccw). r_fn/w_fn take t in 0..1."""
    outer, inner = [], []
    for i in range(n + 1):
        t = i / n
        a = a0 + (a1 - a0) * t
        r = r_fn(t)
        w = max(0.3, w_fn(t))
        outer.append(P(r + w / 2, a, cx, cy))
        inner.append(P(r - w / 2, a, cx, cy))
    return cr_path(outer + inner[::-1], closed=True)


def centerline(a0, a1, r_fn, n=80):
    return cr_path([P(r_fn(i / n), a0 + (a1 - a0) * i / n) for i in range(n + 1)], closed=False)


def taper(t, a=0.12, b=0.12, lo=0.15):
    """1 in the middle, easing to lo at both ends."""
    k = 1.0
    if t < a:
        k = lo + (1 - lo) * math.sin(t / a * math.pi / 2)
    elif t > 1 - b:
        k = lo + (1 - lo) * math.sin((1 - t) / b * math.pi / 2)
    return k


def wob(t, *terms):
    """sum of sin terms: (amp, freq, phase)."""
    return sum(a * math.sin(2 * math.pi * (fr * t) + ph) for a, fr, ph in terms)


def blade(length, width, bend=0.0, tip_round=0.0, base=0.35):
    """Leaf/feather/flame shape along +x from origin. bend curves tip toward +y (in local space)."""
    L, W = length, width
    pts_top, pts_bot = [], []
    n = 14
    for i in range(n + 1):
        t = i / n
        x = L * t
        y0 = bend * L * t * t
        prof = math.sin(math.pi * min(1, t ** 0.75)) ** 0.9
        if t < base:
            prof = max(prof, 0.0)
        w = W / 2 * prof
        pts_top.append((x, y0 - w))
        pts_bot.append((x, y0 + w))
    pts = [(0, 0)] + pts_top[1:] + pts_bot[-2:0:-1]
    return cr_path(pts, closed=True)


def g(content, x=0, y=0, rot=0, s=1, cls=None, extra=''):
    c = f' class="{cls}"' if cls else ''
    return f'<g{c} transform="translate({f(x)},{f(y)}) rotate({f(rot)}) scale({f(s)})"{extra}>{content}</g>'


def path(d, fill='none', stroke=None, sw=None, op=None, extra=''):
    s = f' stroke="{stroke}" stroke-width="{f(sw)}" stroke-linejoin="round" stroke-linecap="round"' if stroke else ''
    o = f' opacity="{f(op)}"' if op is not None else ''
    return f'<path d="{d}" fill="{fill}"{s}{o}{extra}/>'


def radial(id_, stops, r=None, cx=CX, cy=CY, fx=None, fy=None):
    r = r or 120
    fxs = f' fx="{f(fx)}" fy="{f(fy)}"' if fx is not None else ''
    st = ''.join(f'<stop offset="{f(o)}" stop-color="{c}"' + (f' stop-opacity="{f(a)}"' if a is not None else '') + '/>'
                 for o, c, a in [(s + (None,))[:3] for s in stops])
    return f'<radialGradient id="{id_}" gradientUnits="userSpaceOnUse" cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}"{fxs}>{st}</radialGradient>'


def ring_grad(id_, r_in, r_out, cols, R=125):
    """Radial gradient whose stops sit across a band r_in..r_out (cols spread evenly)."""
    stops = [(0, cols[0])]
    for i, c in enumerate(cols):
        stops.append(((r_in + (r_out - r_in) * i / (len(cols) - 1)) / R, c))
    stops.append((1, cols[-1]))
    return radial(id_, stops, r=R)


def linear(id_, stops, x1=0, y1=0, x2=1, y2=0, user=False):
    u = ' gradientUnits="userSpaceOnUse"' if user else ''
    st = ''.join(f'<stop offset="{f(o)}" stop-color="{c}"' + (f' stop-opacity="{f(a)}"' if a is not None else '') + '/>'
                 for o, c, a in [(s + (None,))[:3] for s in stops])
    return f'<linearGradient id="{id_}" x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}"{u}>{st}</linearGradient>'


def star4(x, y, r, fill='#fff', op=1, thin=0.22, cls=None):
    k = r * thin
    d = (f"M{f(x)},{f(y-r)} Q{f(x+k)},{f(y-k)} {f(x+r)},{f(y)} Q{f(x+k)},{f(y+k)} {f(x)},{f(y+r)} "
         f"Q{f(x-k)},{f(y+k)} {f(x-r)},{f(y)} Q{f(x-k)},{f(y-k)} {f(x)},{f(y-r)}Z")
    c = f' class="{cls}"' if cls else ''
    return f'<path{c} d="{d}" fill="{fill}" opacity="{f(op)}"/>'


def bubble(x, y, r, edge, fill, hl='#fff', sw=1.2):
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fill}" stroke="{edge}" stroke-width="{f(sw)}"/>'
            f'<ellipse cx="{f(x-r*0.35)}" cy="{f(y-r*0.38)}" rx="{f(r*0.32)}" ry="{f(r*0.22)}" fill="{hl}" opacity=".85" transform="rotate(-35 {f(x-r*0.35)} {f(y-r*0.38)})"/>')


def cloud(puffs, fill, edge, hl, sw=2.2):
    """puffs: list of (x,y,r). Draw outline pass, fill pass, then top highlights."""
    out = ''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r+sw/2)}" fill="{edge}"/>' for x, y, r in puffs)
    fil = ''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r-sw/2)}" fill="{fill}"/>' for x, y, r in puffs)
    hi = ''.join(f'<ellipse cx="{f(x-r*.2)}" cy="{f(y-r*.42)}" rx="{f(r*.55)}" ry="{f(r*.28)}" fill="{hl}" opacity=".7"/>' for x, y, r in puffs)
    return out + fil + hi


def svg(body, defs='', size=240):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
            f'<defs>{defs}</defs>{body}</svg>')
