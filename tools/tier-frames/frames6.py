"""v6: same five themes as v5, but everything kept within a thin band around the avatar (max r ~88 vs face r 66)."""
import sys, os, math, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from frames5 import leaf as leaf0, moon, curl, feather, fire, shard, beast, combine


def leaf(x, y, rot, L, W, **kw):
    hl = cr_path([(L * .1, -W * .12), (L * .45, -W * .36), (L * .8, -W * .22)], False)
    return leaf0(x, y, rot, L, W, **kw) + g(path(hl, 'none', '#eaffb0', .9, .7), x, y, rot)

VIEW = 96          # half-size of the crop; content should stay within MAXR
MAXR = 94


def svg6(body, defs, view=None):
    v = view or VIEW
    x0 = CX - v
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x0)} {f(x0)} {f(2*v)} {f(2*v)}" width="{f(2*v)}" height="{f(2*v)}">'
            f'<defs>{defs}</defs>{body}</svg>')


def lip(dark, light, r=66.2):
    return (f'<circle cx="120" cy="120" r="{r}" fill="none" stroke="{dark}" stroke-width="2.2"/>'
            f'<circle cx="120" cy="120" r="{r+1.7}" fill="none" stroke="{light}" stroke-width="1" opacity=".75"/>')


def glints(spots, col='#ffffff'):
    out = ''
    for r, a, s in spots:
        x, y = P(r, a)
        out += f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(s)}" ry="{f(s*.45)}" fill="{col}" opacity=".9" transform="rotate({f(-a+90)} {f(x)} {f(y)})"/>'
    return out


# ---------------------------------------------------------------- 1 bronze
def t1():
    O = '#3b2212'
    defs = ring_grad('wood', 65, 80, ['#4a2a14', '#8f5730', '#dca46a', '#b0713f', '#6b3d1d', '#3f2311']) + \
        linear('leaf', [(0, '#3d8a2c'), (0.55, '#79c043'), (1, '#c2f07a')], 0, 0, 1, 0) + \
        linear('cop', [(0, '#6e3218'), (0.35, '#f6b47a'), (0.55, '#c86e3a'), (1, '#5a2812')], 0, 0, 1, 0)
    rf = lambda t: 72.6 + wob(t, (0.9, 3, 0), (0.5, 7, 1))
    wf = lambda t: (12 + wob(t, (1.4, 2, .5), (.7, 5, 2))) * taper(t, .06, .1, .3)
    b = path(strand(212, 212 - 372, rf, wf, 140), 'url(#wood)', O, 2.3)
    for k in range(40):
        a = 212 - 372 * (k + .5) / 40 + (k * 37 % 7 - 3)
        t = (212 - a) / 372
        r = rf(t); w = wf(t)
        if w < 6:
            continue
        off = ((k * 53) % 9 - 4) / 4 * w * 0.26
        p0 = P(r + off - 1.1, a + 2.2); p1 = P(r + off + .3, a); p2 = P(r + off - .8, a - 2.6)
        b += path(cr_path([p0, p1, p2], False), 'none', '#3f2210', 1.0, .5)
    b += path(strand(172, 12, lambda t: rf((212 - (172 - 160 * t)) / 372) + 3, lambda t: 2.4 * taper(t, .3, .3, .05), 60), '#ffe9c4', None, None, .6)
    kx, ky = P(72.5, 118)
    b += f'<ellipse cx="{f(kx)}" cy="{f(ky)}" rx="3" ry="2" fill="#4a2a14" stroke="#2c170a" stroke-width="1" transform="rotate(28 {f(kx)} {f(ky)})"/>'
    b += lip('#2c170a', '#e6b07a')
    # vine wrapping lower-left, leaves lying along the ring
    vr = lambda t: 72.6 + 5 * math.sin(2 * math.pi * 4.2 * t + .4)
    vd = centerline(262, 132, vr, 120)
    b += path(vd, 'none', '#1f4a18', 4.0) + path(vd, 'none', '#5ea236', 2.4) + path(vd, 'none', '#c4ef7c', .8, .6)
    for a, s, spr in [(260, 17, 70), (248, 21, -68), (238, 21, 68), (227, 21, -66), (217, 22, 66), (205, 19, -66), (190, 17, 68), (172, 15, -68), (154, 13, 68)]:
        t = (262 - a) / 130
        b += leaf(*P(vr(t) + 3.5, a), -a + spr, s, s * .55)
    for a, s, spr in [(62, 15, -64), (51, 19, 60), (40, 14, -60)]:
        b += leaf(*P(77, a), -a + spr, s, s * .55)
    # small berries in the cluster
    for r, a in [(81, 232), (82.5, 223), (80.5, 213), (78.5, 241)]:
        b += bubble(*P(r, a), 2.8, '#5a1010', '#e0443a', '#ffd0c8', 1.0)
    cx, cy = P(72.5, 205)
    clasp = (f'<rect x="-5.5" y="-9.5" width="11" height="19" rx="3" fill="url(#cop)" stroke="{O}" stroke-width="1.9"/>'
             f'<rect x="-5.5" y="-3.4" width="11" height="2" fill="#ffdcb4" opacity=".75"/>'
             f'<circle cx="0" cy="-6.4" r="1.4" fill="#ffe2c4" stroke="#5a2812" stroke-width=".8"/>'
             f'<circle cx="0" cy="6.4" r="1.4" fill="#ffe2c4" stroke="#5a2812" stroke-width=".8"/>')
    b += g(clasp, cx, cy, -205 + 90)
    return {'body': svg6(b, defs)}


# ---------------------------------------------------------------- 2 silver
def t2():
    O = '#1e2f6a'
    defs = ring_grad('silv', 64, 82, ['#3a4f8f', '#a9b9e6', '#f4f7ff', '#c6d2f2', '#7186c4', '#33467f']) + \
        ring_grad('aqua', 65, 81, ['#1f4fa8', '#3f8fe0', '#9adcff', '#effcff', '#7cc8f6', '#2e6cc0', '#1e4a9a']) + \
        linear('moon', [(0, '#fff8d2'), (0.55, '#eef0ff'), (1, '#a6b2ea')], 0, 0, 1, 1) + \
        linear('wave', [(0, '#f2fbff'), (0.45, '#8ad2f8'), (1, '#2a6cc4')], 0, 0, 1, 1)
    b = ''
    rf = lambda t: 73 + wob(t, (1.0, 2, 0), (0.5, 5, 1))
    wf = lambda t: (13 + wob(t, (1.6, 3, .3))) * taper(t, .1, .07, .12)
    b += path(strand(118, 118 - 336, rf, wf, 160), 'url(#aqua)', O, 2.1)
    b += path(centerline(114, 114 - 328, lambda t: rf(t) - 4, 140), 'none', '#1f4aa0', 1.0, .5)
    for a0, a1, r, w in [(98, 32, 77, 2.2), (8, -40, 76.5, 1.8), (-150, -205, 75.5, 2), (-100, -130, 77, 1.5)]:
        b += path(strand(a0, a1, lambda t, r=r: r, lambda t, w=w: w * taper(t, .3, .3, .05), 30), '#ffffff', None, None, .85)
    b += path(strand(160, 160 - 300, lambda t: 69.8 + wob(t, (1.6, 2.5, 1.2)), lambda t: 3.4 * taper(t, .1, .1, .15), 140), 'url(#silv)', O, 1.3)
    b += lip('#16245a', '#dbe8ff')
    # small wave crests riding the band at lower-right, curling along the ring
    for a, s, spr in [(-80, 20, 64), (-62, 23, 60), (-42, 24, 56), (-22, 22, 60), (-4, 18, 64)]:
        b += curl(*P(74, a), -a + spr, s)
    for k in range(14):
        a = 22 + 5.2 * k
        b += bubble(*P(79.6 + (k % 2) * .8, a), 1.0 + (k % 3) * .3, '#3a5aa8', '#ffffff', '#ffffff', .6)
    for r, a, s in [(86, -52, 2.6), (86.5, -32, 2), (85, -12, 2.2), (86, -70, 1.8), (84, -88, 2)]:
        b += bubble(*P(r, a), s, O, '#d6f3ff', '#fff', .9)
    b += moon(*P(76, 134), 15, 28)
    b += glints([(77.5, 70, 2.2), (78, -160, 1.8), (76.5, 165, 1.6)])
    b += star4(*P(85, 108), 3.6, '#fff7d0') + star4(*P(84, 160), 2.6, '#ffffff', .95) + star4(*P(84, 58), 2.4, '#ffffff', .85)
    return {'body': svg6(b, defs)}


# ---------------------------------------------------------------- 3 gold
def t3():
    O = '#5a1a06'
    defs = ring_grad('gold', 65, 80, ['#6b3a0a', '#c98a1e', '#fff3b0', '#f2c14a', '#a5650f', '#5c300a']) + \
        linear('feath', [(0, '#fff1a0'), (0.3, '#ffc23a'), (0.65, '#ff6a1e'), (1, '#d0201a')], 0, 0, 1, 0) + \
        ring_grad('fireA', 72, 88, ['#ffb02a', '#ff6a1a', '#e0321a', '#b8160c']) + \
        ring_grad('fireB', 73, 85, ['#fff6b0', '#ffd23a', '#ff9a1e']) + \
        ring_grad('fireC', 74, 82, ['#ffffff', '#fff3a0']) + \
        radial('orb', [(0, '#ffffff'), (0.35, '#ffe46a'), (0.8, '#e8771a'), (1, '#9a2a0a')], r=8, cx=-2, cy=-2)
    b = ''
    rf = lambda t: 72.6 + wob(t, (0.7, 3, 0))
    wf = lambda t: (11 + wob(t, (1.4, 2, 1.3))) * taper(t, .05, .06, .4)
    b += path(strand(-40, 320, rf, wf, 140), 'url(#gold)', O, 2.3)
    b += path(strand(-70, 40, lambda t: 79.6 + wob(t, (.8, 2, 0)), lambda t: 2.6 * taper(t, .15, .15, .1), 60), 'url(#gold)', O, 1.2)
    # engraved scroll pattern on the band + shine
    b += path(centerline(-40, 320, lambda t: rf(t) - 1.8, 140), 'none', '#7a4410', .8, .45)
    for k in range(18):
        a = -30 + 20 * k
        x, y = P(rf(((a + 40) % 360) / 360) + 1.6, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r=".9" fill="#7a4410" opacity=".55"/>'
    b += path(strand(165, 25, lambda t: 75.6, lambda t: 2.4 * taper(t, .25, .25, .05), 50), '#fffbe0', None, None, .85)
    b += glints([(75.5, 120, 2.6), (75, 40, 2), (74.5, 200, 1.8)])
    for r, a, s in [(82, 150, 1.2), (84, 118, 1), (81, 176, 1.1), (83, 92, .9), (85, 135, .8)]:
        x, y = P(r, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s)}" fill="#fff4b0"/>'
    b += fire(222, 48, 77, 8, 12, 12, .6, 'url(#fireA)', O, 1.8, 3)
    b += fire(212, 58, 77, 5.5, 12, 8, .6, 'url(#fireB)', None, 0, 5)
    b += lip('#4a1804', '#ffe9a0')
    # phoenix tail feathers lying along the lower-right
    for a, L, spr in [(-96, 26, 70), (-80, 31, 68), (-64, 34, 66), (-48, 34, 66), (-32, 31, 68), (-17, 26, 70), (-4, 20, 74)]:
        b += feather(*P(69, a), -a + spr, L, 13, .08)
    ox, oy = P(74, -100)
    setting = (path(cr_path([(-11, -3), (-7, -9), (0, -10.5), (7, -9), (11, -3), (7, 4), (0, 5), (-7, 4)]), 'url(#gold)', O, 1.6) +
               f'<circle cx="0" cy="-2.4" r="6.4" fill="url(#orb)" stroke="{O}" stroke-width="1.4"/>' +
               '<ellipse cx="-2.2" cy="-4.6" rx="2.2" ry="1.3" fill="#fff" opacity=".9"/>')
    b += g(setting, ox, oy + 4, 0)
    for r, a, s in [(84, 150, 1.6), (85, 100, 1.3), (83, 185, 1.4), (85.5, 128, 1.1)]:
        x, y = P(r, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s)}" fill="#ffe07a" opacity=".95"/>'
    fx = fire(205, 65, 77, 3.6, 12, 5, .6, 'url(#fireC)', None, 0, 5)
    return {'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 4 diamond
def t4():
    O = '#1c2470'
    defs = ring_grad('ice', 65, 80, ['#2a2f8a', '#6f86e8', '#d9f2ff', '#a8d8ff', '#6c6ce0', '#2a2a7a']) + \
        radial('halo', [(0, '#9fdcff', 0), (0.74, '#9fdcff', 0), (0.84, '#8fd0ff', .6), (0.93, '#b48cff', .25), (1, '#b48cff', 0)], r=90)
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    b = ''
    rf = lambda t: 72.8 + wob(t, (0.4, 3, .2))
    n = 32
    W = lambda i: 12 + 1.0 * math.sin(i * 1.9)
    for i in range(n):
        a0 = 90 - 360 * i / n; a1 = 90 - 360 * (i + 1) / n
        t0, t1_ = i / n, (i + 1) / n
        o0, o1 = P(rf(t0) + W(i) / 2, a0), P(rf(t1_) + W(i + 1) / 2, a1)
        i0, i1 = P(rf(t0) - W(i) / 2, a0), P(rf(t1_) - W(i + 1) / 2, a1)
        m0, m1 = P(rf(t0) + (1.4 if i % 2 else -1.4), a0), P(rf(t1_) + (-1.4 if i % 2 else 1.4), a1)
        light = '#e6f8ff' if i % 2 else '#c4e8ff'
        dark = '#6d74e6' if i % 2 else '#8a8cf0'
        b += path(f'M{f(o0[0])},{f(o0[1])} L{f(o1[0])},{f(o1[1])} L{f(m1[0])},{f(m1[1])} L{f(m0[0])},{f(m0[1])}Z', light)
        b += path(f'M{f(m0[0])},{f(m0[1])} L{f(m1[0])},{f(m1[1])} L{f(i1[0])},{f(i1[1])} L{f(i0[0])},{f(i0[1])}Z', dark)
        # facet edge line
        b += path(f'M{f(o1[0])},{f(o1[1])} L{f(i1[0])},{f(i1[1])}', 'none', '#ffffff', .5, .45)
    wf = lambda t: 12 + 1.0 * math.sin(t * n * 1.9)
    b += path(strand(90, -270, lambda t: rf(t) + wf(t) / 2, lambda t: .01, 160), 'none', O, 2.0)
    b += glints([(76, 128, 2.6), (76.5, 20, 2), (75.5, -120, 2.2), (76, 200, 1.6)])
    for a in (150, 175, -10, -60, -100, -150, 110):
        b += star4(*P(74, a), 2.4, '#ffffff', .9)
    b += '<circle cx="120" cy="120" r="69.6" fill="none" stroke="#ffffff" stroke-width=".7" stroke-dasharray="1.2 3.4" opacity=".7"/>'
    b += lip('#141a5a', '#d8f0ff')
    for k in range(18):
        a = 112 + 6.4 * k
        x, y = P(84, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{1.3 if k%3==0 else .8}" fill="#e8f6ff" opacity=".9"/>'
    for a, L, W_, spr in [(88, 13, 9, -14), (76, 19, 11, -4), (64, 16, 10, 6), (54, 12, 8, 14), (98, 10, 7, -20), (44, 9, 6, 22)]:
        b += shard(*P(73, a), -a + spr, L, W_)
    for a, L, W_, spr in [(224, 15, 9, -6), (237, 11, 7, 10), (211, 10, 6.5, -16)]:
        b += shard(*P(74, a), -a + spr, L, W_)
    b += star4(*P(85, 38), 7, '#ffffff') + star4(*P(85, 38), 3, '#bfe6ff')
    b += star4(*P(84, 150), 2.8, '#e8f6ff', .9) + star4(*P(84, 255), 2.4, '#ffffff', .85) + star4(*P(84, -30), 2.2, '#dff', .8)
    return {'back': svg6(back, defs), 'body': svg6(b, defs)}


# ---------------------------------------------------------------- 5 legend
def t5():
    O = '#3a1650'
    defs = (linear('rib1', [(0, '#ff7ac8'), (0.5, '#c67bff'), (1, '#6f8cff')], 0, 0, 1, 1) +
            linear('rib2', [(0, '#6ee8ff'), (0.5, '#fff2a0'), (1, '#ffb36a')], 1, 0, 0, 1) +
            ring_grad('rim', 66, 79, ['#5a2a8a', '#c9a2ff', '#fff6d8', '#ffd27a', '#b06ad8', '#4a2070']) +
            radial('halo', [(0, '#ffd6f6', 0), (0.74, '#ffd6f6', 0), (0.84, '#ffb8ec', .6), (0.94, '#9fb4ff', .25), (1, '#9fb4ff', 0)], r=90) +
            linear('horn', [(0, '#fff3b0'), (1, '#e0a030')], 0, 0, 0, 1) +
            radial('fur', [(0, '#fffaf2'), (0.7, '#ffeedd'), (1, '#f5d2c0')], r=24, cx=-4, cy=-22) +
            radial('gem', [(0, '#ffffff'), (0.4, '#ffd2f4'), (0.85, '#d24ab8'), (1, '#6a1060')], r=7, cx=-2, cy=-2))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    mc = '<g fill="none" stroke="#ffe7a0" stroke-linecap="round">'
    mc += '<circle cx="120" cy="120" r="87" stroke-width="1.2" opacity=".85"/><circle cx="120" cy="120" r="82.5" stroke-width=".7" opacity=".7"/>'
    for k in range(32):
        a = 360 * k / 32
        x, y = P(84.8, a)
        kind = k % 4
        if kind == 0:
            mc += f'<circle cx="{f(x)}" cy="{f(y)}" r="1.3" stroke-width=".8"/>'
        elif kind == 2:
            q = [P(86.4, a), P(83.4, a - 1.1), P(83.4, a + 1.1)]
            mc += '<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in q) + 'Z" stroke-width=".7"/>'
        else:
            x1, y1 = P(83.4, a); x2, y2 = P(86.2, a)
            mc += f'<path d="M{f(x1)},{f(y1)} L{f(x2)},{f(y2)}" stroke-width=".9"/>'
    mc += '</g>'
    b = path(strand(0, 360, lambda t: 71.5, lambda t: 5.5, 120), 'url(#rim)', O, 1.7)

    def hl_rib(a0, a1, r0, amp, ph, w):
        rf = lambda t: r0 + amp * math.sin(2 * math.pi * 1.5 * t + ph) + w * .18
        wf = lambda t: 1.6 * abs(math.cos(2 * math.pi * 2.0 * t + ph)) * taper(t, .1, .1, .05)
        return path(strand(a0, a1, rf, wf, 160), '#ffffff', None, None, .6)

    def rib(a0, a1, r0, amp, ph, w, fill):
        rf = lambda t: r0 + amp * math.sin(2 * math.pi * 1.5 * t + ph)
        wf = lambda t: w * (0.25 + 0.75 * abs(math.cos(2 * math.pi * 2.0 * t + ph))) * taper(t, .06, .06, .2)
        return path(strand(a0, a1, rf, wf, 160), fill, O, 1.6)
    b += rib(150, 150 - 300, 73.5, 3, 0, 10, 'url(#rib1)')
    b += hl_rib(150, 150 - 300, 73.5, 3, 0, 10)
    b += rib(-20, -20 + 300, 73, 3, 1.6, 9, 'url(#rib2)')
    b += hl_rib(-20, -20 + 300, 73, 3, 1.6, 9)
    b += path(strand(120, 20, lambda t: 77, lambda t: 1.6 * taper(t, .3, .3, .05), 40), '#ffffff', None, None, .75)
    b += glints([(75, 160, 2.2), (74.5, -150, 1.8), (75, 30, 1.6)])
    b += lip('#2a0e3a', '#ffe4f6')
    gx, gy = P(77, 90)
    b += star4(gx, gy - 2, 12, '#ffe39a', 1, .3)
    b += f'<circle cx="{f(gx)}" cy="{f(gy-2)}" r="6.2" fill="url(#gem)" stroke="{O}" stroke-width="1.4"/>'
    b += f'<ellipse cx="{f(gx-1.6)}" cy="{f(gy-3.8)}" rx="1.7" ry="1" fill="#fff" opacity=".9"/>'
    # guardian peeking over the lower-right of the ring, kept inside the frame's outer edge
    hc = P(70, -42); rot = 40; sc = .78
    ra = math.radians(rot)
    bx, by = hc[0] - (17 * sc) * math.sin(ra), hc[1] + (17 * sc) * math.cos(ra)
    b += g(beast(), bx, by, rot, sc)
    for a in (-24, -61):
        px, py = P(73, a)
        b += g(f'<ellipse cx="0" cy="0" rx="6.4" ry="4.8" fill="url(#fur)" stroke="{O}" stroke-width="1.5"/>' +
               path('M-1.8,2.3 L-1.8,.5 M1.8,2.3 L1.8,.5', 'none', O, .8, .7), px, py, -a + 90)
    b += star4(*P(84, 128), 3, '#ffffff') + star4(*P(84, 20), 2.4, '#fff4c8', .9) + star4(*P(84, 250), 2.2, '#ffe0f4', .9)
    cl = ''
    lx, ly = P(69, 214)
    cl += cloud([(lx - 15, ly + 5, 8), (lx - 4, ly - 2, 10.5), (lx + 9, ly + 2.5, 8.5), (lx + 2, ly + 8, 7.5)], '#fff6fb', '#7a3a8a', '#ffffff', 1.8)
    rx_, ry_ = P(77, 42)
    cl += cloud([(rx_ - 8, ry_ + 2.5, 6.5), (rx_ + 1.5, ry_ - 2, 8.5), (rx_ + 10, ry_ + 2.5, 6.5)], '#f2f6ff', '#4a4a9a', '#ffffff', 1.6)
    lids = ('<ellipse cx="-7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/><ellipse cx="7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/>' +
            path('M-11,-18 Q-7.5,-15.2 -4,-18', 'none', '#4a2050', 1.8) + path('M4,-18 Q7.5,-15.2 11,-18', 'none', '#4a2050', 1.8))
    blink = g(lids, bx, by, rot, sc)
    return {'back': svg6(back, defs), 'magic': svg6(mc, defs), 'body': svg6(b, defs), 'cloud': svg6(cl, defs), 'blink': svg6(blink, defs)}


ALL = [t1, t2, t3, t4, t5]


def combine6(layers, order):
    defs, body = '', ''
    for k in order:
        if k in layers:
            m = re.search(r'<defs>(.*?)</defs>(.*)</svg>$', layers[k], re.S)
            defs = defs or m.group(1)
            body += m.group(2)
    return svg6(body, defs)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i, fn in enumerate(ALL, 1):
        L = fn()
        for k, v in L.items():
            open(f'{out}/t{i}-{k}.svg', 'w').write(v)
        open(f'{out}/t{i}-all.svg', 'w').write(combine6(L, ['back', 'magic', 'body', 'fx', 'cloud']))
    print('ok')
