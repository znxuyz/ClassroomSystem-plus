import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import math, random
from lib import *


def leaf(x, y, rot, L, W, fill='url(#leaf)', edge='#1f4a18', rib='#d6f59a', bend=0.08, sw=1.6):
    d = blade(L, W, bend=bend)
    rd = cr_path([(L * 0.12, 0), (L * 0.5, bend * L * 0.25), (L * 0.86, bend * L * 0.7)], closed=False)
    return g(path(d, fill, edge, sw) + path(rd, 'none', rib, 0.9, 0.8), x, y, rot)


# ---------------------------------------------------------------- 1 bronze: vine & wood ring
def t1():
    O = '#3b2212'
    defs = ring_grad('wood', 64, 82, ['#4a2a14', '#8f5730', '#d8a066', '#b0713f', '#6b3d1d', '#3f2311']) + \
        linear('leaf', [(0, '#3d8a2c'), (0.55, '#79c043'), (1, '#b8ec6c')], 0, 0, 1, 0) + \
        linear('cop', [(0, '#6e3218'), (0.35, '#f0a86a'), (0.55, '#c86e3a'), (1, '#5a2812')], 0, 0, 1, 0)
    rf = lambda t: 73 + wob(t, (1.3, 3, 0), (0.7, 7, 1))
    wf = lambda t: (13.5 + wob(t, (2.0, 2, .5), (1.0, 5, 2))) * taper(t, .06, .1, .3)
    b = path(strand(212, 212 - 372, rf, wf, 140), 'url(#wood)', O, 2.4)
    # bark grain
    for k in range(34):
        a = 212 - 372 * (k + .5) / 34 + (k * 37 % 7 - 3)
        t = (212 - a) / 372
        r = rf(t); w = wf(t)
        if w < 6:
            continue
        off = ((k * 53) % 9 - 4) / 4 * w * 0.28
        p0 = P(r + off - 1.2, a + 2.2); p1 = P(r + off + .3, a); p2 = P(r + off - .8, a - 2.6)
        b += path(cr_path([p0, p1, p2], False), 'none', '#3f2210', 1.1, .55)
    # light on the upper arc
    b += path(strand(170, 15, lambda t: rf((212 - (170 - 155 * t)) / 372) + 3.2,
                     lambda t: 2.6 * taper(t, .3, .3, .05), 60), '#ffe6bd', None, None, .55)
    # a knot
    kx, ky = P(73, 118)
    b += f'<ellipse cx="{f(kx)}" cy="{f(ky)}" rx="3.2" ry="2.2" fill="#4a2a14" stroke="#2c170a" stroke-width="1" transform="rotate(28 {f(kx)} {f(ky)})"/>'
    # twig at the free end
    tx, ty = P(77, 196)
    b += g(path(blade(20, 5, bend=-.15), '#9a5e32', O, 1.6), tx, ty, -196 - 25)
    b += leaf(*P(91, 202), -202 - 40, 15, 8)
    # vine wrapping lower-left
    vr = lambda t: 73 + 6.5 * math.sin(2 * math.pi * 4.2 * t + .4)
    vd = centerline(262, 132, vr, 120)
    b += path(vd, 'none', '#1f4a18', 4.4) + path(vd, 'none', '#5ea236', 2.6) + path(vd, 'none', '#c4ef7c', .9, .6)
    for a, s, spr in [(258, 20, 28), (246, 26, -22), (236, 32, 20), (226, 34, -6), (216, 30, 34), (238, 22, 60), (200, 22, -28), (182, 19, 22), (162, 16, -20), (146, 13, 18)]:
        t = (262 - a) / 130
        r = vr(t) + 3
        b += leaf(*P(r, a), -a + spr, s, s * 0.52)
    # little sprout + leaves upper-right
    for a, s, spr in [(60, 18, -30), (49, 23, 12), (38, 15, 40)]:
        b += leaf(*P(78, a), -a + spr, s, s * .5)
    # copper clasp tying the branch ends
    cx, cy = P(73, 205)
    clasp = (f'<rect x="-6" y="-12" width="12" height="24" rx="3.5" fill="url(#cop)" stroke="{O}" stroke-width="2"/>'
             f'<rect x="-6" y="-4.5" width="12" height="2.2" fill="#ffd2a4" opacity=".7"/>'
             f'<circle cx="0" cy="-8" r="1.6" fill="#ffe2c4" stroke="#5a2812" stroke-width=".8"/>'
             f'<circle cx="0" cy="8" r="1.6" fill="#ffe2c4" stroke="#5a2812" stroke-width=".8"/>')
    b += g(clasp, cx, cy, -205 + 90)
    return {'body': svg(b, defs)}


# ---------------------------------------------------------------- 2 silver: moonlit wave ring
def moon(x, y, R, rot=0):
    # crescent = big circle minus offset circle, built as a path of two arcs
    d = (f"M0,{-R} A{R},{R} 0 0,0 0,{R} A{R*1.25},{R*1.25} 0 0,1 0,{-R}Z")
    return g(path(d, 'url(#moon)', '#2b3a6e', 2.2) +
             path(f"M{-R*0.35},{-R*0.85} A{R*0.9},{R*0.9} 0 0,0 {-R*0.85},{R*0.2}", 'none', '#fffbe6', 1.8, .85), x, y, rot)


def curl(x, y, rot, s, fill='url(#wave)', edge='#22356e'):
    # a wave crest with a curled tip, local +x outward
    pts = [(0, -6), (10, -10), (20, -9), (28, -3), (30, 4), (26, 9), (20, 9), (17, 5), (20, 2), (23, 3), (22, -1),
           (16, -3), (8, 1), (0, 6)]
    pts = [(px * s / 30, py * s / 30) for px, py in pts]
    d = cr_path(pts, True)
    foam = cr_path([(p[0], p[1]) for p in [(4 * s / 30, -6 * s / 30), (14 * s / 30, -9.5 * s / 30), (24 * s / 30, -6 * s / 30)]], False)
    return g(path(d, fill, edge, 1.8) + path(foam, 'none', '#ffffff', 1.4, .9), x, y, rot)


def t2():
    O = '#1e2f6a'
    defs = ring_grad('silv', 63, 83, ['#3a4f8f', '#a9b9e6', '#f4f7ff', '#c6d2f2', '#7186c4', '#33467f']) + \
        ring_grad('aqua', 64, 88, ['#1f4fa8', '#3f8fe0', '#8fd6ff', '#e6fbff', '#7cc8f6', '#2e6cc0', '#1e4a9a']) + \
        linear('moon', [(0, '#fff8d2'), (0.55, '#eef0ff'), (1, '#a6b2ea')], 0, 0, 1, 1) + \
        linear('wave', [(0, '#f2fbff'), (0.45, '#8ad2f8'), (1, '#2a6cc4')], 0, 0, 1, 1)
    b = ''
    # main water band, thick, gap at the moon
    rf = lambda t: 75 + wob(t, (1.8, 2, 0), (0.8, 5, 1))
    wf = lambda t: (15 + wob(t, (2.5, 3, .3))) * taper(t, .1, .07, .12)
    b += path(strand(116, 116 - 334, rf, wf, 160), 'url(#aqua)', O, 2.2)
    # inner deep line + flowing white streaks
    b += path(centerline(112, 112 - 326, lambda t: rf(t) - 4.5, 140), 'none', '#1f4aa0', 1.1, .55)
    for a0, a1, r, w in [(96, 30, 79, 2.4), (10, -40, 78.5, 2), (-150, -205, 77, 2.2), (-100, -130, 79, 1.6)]:
        b += path(strand(a0, a1, lambda t, r=r: r, lambda t, w=w: w * taper(t, .3, .3, .05), 30), '#ffffff', None, None, .85)
    # silver thread looping over the water
    rf2 = lambda t: 69.5 + wob(t, (2.2, 2.5, 1.2))
    b += path(strand(160, 160 - 300, rf2, lambda t: 4 * taper(t, .1, .1, .15), 140), 'url(#silv)', O, 1.4)
    # waves crashing out of the lower-right
    for a, s, spr in [(-70, 30, 16), (-52, 42, 4), (-32, 36, -10), (-14, 26, -20), (-88, 22, 26)]:
        b += curl(*P(82, a), -a + spr, s)
    # spray
    for r, a, s in [(112, -48, 4.6), (118, -34, 3), (108, -22, 3.6), (100, -6, 2.6), (116, -62, 2.4), (104, -80, 3), (124, -50, 1.8)]:
        b += bubble(*P(r, a), s, O, '#d6f3ff')
    # crescent moon upper-left
    b += moon(*P(82, 136), 25, 28)
    b += star4(*P(104, 112), 6.5, '#fff7d0') + star4(*P(103, 160), 4, '#ffffff', .95) + star4(*P(96, 62), 3.4, '#ffffff', .85)
    return {'body': svg(b, defs)}


# ---------------------------------------------------------------- 3 gold: phoenix-feather fire ring
def feather(x, y, rot, L, W, bend=0.1):
    d = blade(L, W, bend=bend)
    q = cr_path([(0, 0), (L * .5, bend * L * .25), (L * .9, bend * L * .81)], False)
    barbs = ''
    for i in range(3, 17):
        t = i / 18
        bx, by = L * t, bend * L * t * t
        w = W / 2 * math.sin(math.pi * t ** .75) * .9
        for sgn in (-1, 1):
            barbs += path(f"M{f(bx)},{f(by)} Q{f(bx+W*.25)},{f(by+sgn*w*.6)} {f(bx+W*.55)},{f(by+sgn*w)}", 'none', '#fff0b0', .55, .55)
    # notches in the vane
    notch = ''
    for t, sgn in [(.42, -1), (.58, 1), (.7, -1)]:
        bx, by = L * t, bend * L * t * t
        w = W / 2 * math.sin(math.pi * t ** .75)
        notch += path(f"M{f(bx)},{f(by+sgn*w*1.05)} L{f(bx+W*.5)},{f(by+sgn*w*.35)}", 'none', '#7a1206', 1.2, .9)
    ex, ey = L * .78, bend * L * .6
    eye = (f'<ellipse cx="{f(ex)}" cy="{f(ey)}" rx="{f(W*.36)}" ry="{f(W*.24)}" fill="#ffe27a" stroke="#7a1206" stroke-width=".9"/>'
           f'<ellipse cx="{f(ex)}" cy="{f(ey)}" rx="{f(W*.22)}" ry="{f(W*.14)}" fill="#2fb7a8"/>'
           f'<ellipse cx="{f(ex)}" cy="{f(ey)}" rx="{f(W*.1)}" ry="{f(W*.07)}" fill="#14305a"/>')
    return g(path(d, 'url(#feath)', '#6a1206', 1.8) + barbs + notch + path(q, 'none', '#ffe9a0', 1.2, .9) + eye, x, y, rot)


def flame(x, y, rot, L, W, bend=-.35, fill='url(#fl)', edge='#7a1a06', sw=1.6):
    return g(path(blade(L, W, bend=bend), fill, edge, sw), x, y, rot)


def fire(a0, a1, r0, w0, n, h, lean, fill, edge, sw, seed=1):
    """fire ribbon along the ring: inner edge smooth, outer edge rises into n tongues leaning toward a1."""
    rnd = random.Random(seed)
    inner, outer = [], []
    m = 120
    for i in range(m + 1):
        t = i / m
        a = a0 + (a1 - a0) * t
        w = w0 * taper(t, .12, .12, .2)
        inner.append(P(r0 - w / 2, a))
    tips = []
    for k in range(n):
        t = (k + .5) / n
        hk = h * (0.6 + 0.4 * rnd.random()) * taper(t, .2, .2, .35)
        tips.append((t, hk))
    for k in range(n + 1):
        t = k / n
        a = a0 + (a1 - a0) * t
        w = w0 * taper(t, .12, .12, .2)
        outer.append(P(r0 + w / 2, a))  # valley
        if k < n:
            tt, hk = tips[k]
            am = a0 + (a1 - a0) * (t + .55 / n)
            outer.append(P(r0 + w / 2 + hk * .55, am))
            at = a0 + (a1 - a0) * (t + (1 + lean) / n)
            outer.append(P(r0 + w / 2 + hk, at))
            outer.append(P(r0 + w / 2 + hk * .35, a0 + (a1 - a0) * (t + .9 / n)))
    return path(cr_path(outer + inner[::-1], True, tension=.9), fill, edge, sw)


def t3():
    O = '#5a1a06'
    defs = ring_grad('gold', 64, 83, ['#6b3a0a', '#c98a1e', '#fff3b0', '#f2c14a', '#a5650f', '#5c300a']) + \
        linear('feath', [(0, '#fff1a0'), (0.3, '#ffc23a'), (0.65, '#ff6a1e'), (1, '#d0201a')], 0, 0, 1, 0) + \
        ring_grad('fireA', 70, 112, ['#ffb02a', '#ff6a1a', '#e0321a', '#b8160c']) + \
        ring_grad('fireB', 72, 104, ['#fff6b0', '#ffd23a', '#ff9a1e']) + \
        ring_grad('fireC', 74, 96, ['#ffffff', '#fff3a0']) + \
        radial('orb', [(0, '#ffffff'), (0.35, '#ffe46a'), (0.8, '#e8771a'), (1, '#9a2a0a')], r=11, cx=-3, cy=-3)
    b = ''
    # fire ribbon over the upper-left, behind the ring
    b += fire(215, 55, 80, 12, 9, 30, .6, 'url(#fireA)', O, 2.0, 3)
    b += fire(205, 65, 80, 8, 9, 20, .6, 'url(#fireB)', None, 0, 5)
    # gold ring + thin second loop
    rf = lambda t: 73 + wob(t, (1.0, 3, 0))
    wf = lambda t: (12 + wob(t, (2.0, 2, 1.3))) * taper(t, .05, .06, .4)
    b += path(strand(-40, 320, rf, wf, 140), 'url(#gold)', O, 2.4)
    b += path(strand(-60, 190, lambda t: 82 + wob(t, (1.5, 2, 0)), lambda t: 3.4 * taper(t, .15, .15, .1), 100), 'url(#gold)', O, 1.3)
    b += path(centerline(-40, 320, lambda t: rf(t) - 2, 140), 'none', '#7a4410', .8, .45)
    b += path(strand(165, 25, lambda t: 76.8, lambda t: 2.6 * taper(t, .25, .25, .05), 50), '#fffbe0', None, None, .85)
    # phoenix tail feathers fanning out of the lower-right
    for a, L, spr in [(-84, 42, 30), (-71, 56, 20), (-58, 68, 10), (-45, 66, 0), (-32, 56, -10), (-19, 44, -18), (-7, 32, -24)]:
        b += feather(*P(71, a), -a + spr, L, 15, .1)
    # orb at the bottom
    ox, oy = P(77, -102)
    setting = (path(cr_path([(-15, -4), (-9, -12), (0, -14), (9, -12), (15, -4), (9, 5), (0, 7), (-9, 5)]), 'url(#gold)', O, 1.8) +
               f'<circle cx="0" cy="-3" r="9" fill="url(#orb)" stroke="{O}" stroke-width="1.6"/>' +
               '<ellipse cx="-3.2" cy="-6.4" rx="3.2" ry="1.9" fill="#fff" opacity=".9"/>')
    b += g(setting, ox, oy + 6, 0)
    for r, a, s in [(112, 150, 2.4), (116, 100, 1.8), (104, 190, 2), (120, 128, 1.5), (110, 70, 1.6)]:
        x, y = P(r, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s)}" fill="#ffd25a" opacity=".95"/>'
    fx = fire(195, 75, 80, 5, 9, 13, .6, 'url(#fireC)', None, 0, 5)
    return {'body': svg(b, defs), 'fx': svg(fx, defs)}


# ---------------------------------------------------------------- 4 diamond: ice-crystal star ring
def shard(x, y, rot, L, W, c1='#e6fbff', c2='#7fc8ff', c3='#5b6fe0', edge='#1c2470'):
    pts = [(0, -W * .45), (L * .72, -W * .5), (L, 0), (L * .72, W * .5), (0, W * .45)]
    d = 'M' + ' L'.join(f'{f(a)},{f(b)}' for a, b in pts) + 'Z'
    top = f'M0,{f(-W*.45)} L{f(L*.72)},{f(-W*.5)} L{f(L)},0 L0,0Z'
    bot = f'M0,0 L{f(L)},0 L{f(L*.72)},{f(W*.5)} L0,{f(W*.45)}Z'
    return g(path(top, c1) + path(bot, c3) + path(f'M{f(L*.72)},{f(-W*.5)} L{f(L)},0 L{f(L*.72)},{f(W*.5)}Z', c2, None, None, .8) +
             path(d, 'none', edge, 1.6) + path(f'M{f(L*.1)},{f(-W*.25)} L{f(L*.62)},{f(-W*.32)}', 'none', '#ffffff', 1.1, .9), x, y, rot)


def t4():
    O = '#1c2470'
    defs = ring_grad('ice', 63, 83, ['#2a2f8a', '#6f86e8', '#d9f2ff', '#a8d8ff', '#6c6ce0', '#2a2a7a']) + \
        radial('halo', [(0, '#9fdcff', 0), (0.5, '#9fdcff', 0), (0.62, '#8fd0ff', .55), (0.8, '#b48cff', .22), (1, '#b48cff', 0)], r=118)
    back = f'<circle cx="120" cy="120" r="118" fill="url(#halo)"/>'
    b = ''
    # faceted ice band: segments alternate light/dark halves
    rf = lambda t: 74 + wob(t, (0.6, 3, .2))
    n = 30
    for i in range(n):
        a0 = 90 - 360 * i / n; a1 = 90 - 360 * (i + 1) / n
        t0 = i / n; t1_ = (i + 1) / n
        w0 = 14 + 1.2 * math.sin(i * 1.9); w1 = 14 + 1.2 * math.sin((i + 1) * 1.9)
        o0, o1 = P(rf(t0) + w0 / 2, a0), P(rf(t1_) + w1 / 2, a1)
        i0, i1 = P(rf(t0) - w0 / 2, a0), P(rf(t1_) - w1 / 2, a1)
        m0, m1 = P(rf(t0) + (1.5 if i % 2 else -1.5), a0), P(rf(t1_) + (-1.5 if i % 2 else 1.5), a1)
        light = '#dff6ff' if i % 2 else '#bfe6ff'
        dark = '#6d74e6' if i % 2 else '#8a8cf0'
        b += path(f'M{f(o0[0])},{f(o0[1])} L{f(o1[0])},{f(o1[1])} L{f(m1[0])},{f(m1[1])} L{f(m0[0])},{f(m0[1])}Z', light)
        b += path(f'M{f(m0[0])},{f(m0[1])} L{f(m1[0])},{f(m1[1])} L{f(i1[0])},{f(i1[1])} L{f(i0[0])},{f(i0[1])}Z', dark)
    # outline of the band
    wf = lambda t: 14 + 1.2 * math.sin(t * n * 1.9)
    b += path(strand(90, -270, lambda t: rf(t) + wf(t) / 2, lambda t: .01, 160), 'none', O, 2.2)
    b += path(strand(90, -270, lambda t: rf(t) - wf(t) / 2, lambda t: .01, 160), 'none', O, 2.0)
    # dotted star orbit, left side
    for k in range(20):
        a = 110 + 6 * k
        x, y = P(93, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{1.6 if k%3==0 else 1}" fill="#e8f6ff" opacity=".9"/>'
    # crystal clusters: top-right big, lower-left small
    for a, L, W, spr in [(88, 30, 14, -10), (75, 50, 18, -2), (62, 38, 15, 6), (50, 26, 11, 14), (100, 20, 9, -16), (40, 16, 8, 20)]:
        b += shard(*P(76, a), -a + spr, L, W)
    for a, L, W, spr in [(222, 32, 14, -6), (236, 22, 10, 10), (208, 18, 9, -16)]:
        b += shard(*P(77, a), -a + spr, L, W)
    # big star by the cluster + small static stars
    b += star4(*P(116, 44), 11, '#ffffff') + star4(*P(116, 44), 4.6, '#bfe6ff')
    b += star4(*P(100, 150), 4, '#e8f6ff', .9) + star4(*P(98, 255), 3.5, '#ffffff', .85) + star4(*P(96, -30), 3, '#dff', .8)
    return {'back': svg(back, defs), 'body': svg(b, defs)}


# ---------------------------------------------------------------- 5 legend: rainbow ribbons, clouds, magic circle, guardian peeking
def beast(blink=False):
    """original chibi guardian: cream head, small gold antler horns, round ears, big eyes. Local origin = chin."""
    O = '#4a2050'
    s = ''
    # horns
    for sx in (-1, 1):
        hd = cr_path([(sx * 5.5, -30), (sx * 6.5, -40), (sx * 10, -47), (sx * 14.5, -50), (sx * 13, -44), (sx * 13, -37), (sx * 12.5, -30)], True)
        s += path(hd, 'url(#horn)', O, 1.6)
    # ears
    for sx in (-1, 1):
        s += f'<ellipse cx="{sx*19}" cy="-26" rx="7" ry="9" fill="#ffe9d6" stroke="{O}" stroke-width="1.8" transform="rotate({sx*30} {sx*19} -26)"/>'
        s += f'<ellipse cx="{sx*19}" cy="-25" rx="3.6" ry="5.2" fill="#ffb3c6" transform="rotate({sx*30} {sx*19} -25)"/>'
    # head
    s += f'<ellipse cx="0" cy="-17" rx="20" ry="17.5" fill="url(#fur)" stroke="{O}" stroke-width="2"/>'
    # forehead mark
    s += star4(0, -27, 3.6, '#ff8ac8')
    # cheeks
    s += '<ellipse cx="-11" cy="-11" rx="4" ry="2.4" fill="#ff9ab8" opacity=".75"/><ellipse cx="11" cy="-11" rx="4" ry="2.4" fill="#ff9ab8" opacity=".75"/>'
    if blink:
        s += path('M-11,-18 Q-7.5,-15.5 -4,-18', 'none', O, 1.8) + path('M4,-18 Q7.5,-15.5 11,-18', 'none', O, 1.8)
    else:
        for ex in (-7.5, 7.5):
            s += f'<ellipse cx="{ex}" cy="-18" rx="3.4" ry="4.2" fill="#3a1640"/>'
            s += f'<circle cx="{ex-1.1}" cy="-19.6" r="1.4" fill="#fff"/><circle cx="{ex+1}" cy="-16.6" r=".7" fill="#fff"/>'
    s += path('M-2.4,-10.5 Q0,-8.6 2.4,-10.5', 'none', O, 1.4)
    return s


def paws(O='#4a2050'):
    s = ''
    for px in (-13, 13):
        s += f'<ellipse cx="{px}" cy="1" rx="7.5" ry="5.6" fill="url(#fur)" stroke="{O}" stroke-width="1.8"/>'
        s += path(f'M{px-2.5},4 L{px-2.5},1.5 M{px+2.5},4 L{px+2.5},1.5', 'none', O, 1.0, .7)
    return s


def t5():
    O = '#3a1650'
    defs = (linear('rib1', [(0, '#ff7ac8'), (0.5, '#c67bff'), (1, '#6f8cff')], 0, 0, 1, 1) +
            linear('rib2', [(0, '#6ee8ff'), (0.5, '#fff2a0'), (1, '#ffb36a')], 1, 0, 0, 1) +
            ring_grad('rim', 66, 80, ['#5a2a8a', '#c9a2ff', '#fff6d8', '#ffd27a', '#b06ad8', '#4a2070']) +
            radial('halo', [(0, '#ffd6f6', 0), (0.52, '#ffd6f6', 0), (0.64, '#ffb8ec', .6), (0.82, '#9fb4ff', .25), (1, '#9fb4ff', 0)], r=118) +
            linear('horn', [(0, '#fff3b0'), (1, '#e0a030')], 0, 0, 0, 1) +
            radial('fur', [(0, '#fffaf2'), (0.7, '#ffeedd'), (1, '#f5d2c0')], r=24, cx=-4, cy=-22) +
            radial('gem', [(0, '#ffffff'), (0.4, '#ffd2f4'), (0.85, '#d24ab8'), (1, '#6a1060')], r=10, cx=-3, cy=-3))
    # back: halo + magic circle (rotating layer)
    back = f'<circle cx="120" cy="120" r="118" fill="url(#halo)"/>'
    mc = f'<g fill="none" stroke="#ffe7a0" stroke-linecap="round">'
    mc += '<circle cx="120" cy="120" r="106" stroke-width="1.6" opacity=".85"/><circle cx="120" cy="120" r="97" stroke-width=".9" opacity=".7"/>'
    # 8-point star polygon
    pts = [P(97, 90 + 45 * k) for k in range(8)]
    order = [pts[(k * 3) % 8] for k in range(9)]
    mc += path('M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in order), 'none', '#ffe7a0', .8, .45)
    for k in range(24):
        a = 360 * k / 24
        x, y = P(101.5, a)
        kind = k % 3
        if kind == 0:
            mc += f'<circle cx="{f(x)}" cy="{f(y)}" r="2" stroke-width="1"/>'
        elif kind == 1:
            x1, y1 = P(99, a); x2, y2 = P(104.5, a)
            mc += f'<path d="M{f(x1)},{f(y1)} L{f(x2)},{f(y2)}" stroke-width="1.2"/>'
        else:
            q = [P(104, a), P(99.5, a - 1.4), P(99.5, a + 1.4)]
            mc += '<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in q) + 'Z" stroke-width=".9"/>'
    mc += '</g>'
    b = ''
    # thin rim under the ribbons keeps the circle readable
    b += path(strand(0, 360, lambda t: 72, lambda t: 6, 120), 'url(#rim)', O, 1.8)
    # two twisting ribbons crossing each other
    def rib(a0, a1, r0, amp, ph, w, fill):
        rf = lambda t: r0 + amp * math.sin(2 * math.pi * 1.5 * t + ph)
        wf = lambda t: w * (0.25 + 0.75 * abs(math.cos(2 * math.pi * 2.0 * t + ph))) * taper(t, .06, .06, .2)
        return path(strand(a0, a1, rf, wf, 160), fill, O, 1.8)
    b += rib(150, 150 - 300, 75, 5, 0, 12, 'url(#rib1)')
    b += rib(-20, -20 + 300, 74, 5, 1.6, 10, 'url(#rib2)')
    b += path(strand(120, 20, lambda t: 79.5, lambda t: 2 * taper(t, .3, .3, .05), 40), '#ffffff', None, None, .7)
    # top gem with a tiny four-point star crown
    gx, gy = P(79, 90)
    b += star4(gx, gy - 4, 15, '#ffe39a', 1, .3) + path(
        f"M{f(gx)},{f(gy-19)} Q{f(gx+4.5)},{f(gy-8.5)} {f(gx+15)},{f(gy-4)} Q{f(gx+4.5)},{f(gy+.5)} {f(gx)},{f(gy+11)} Q{f(gx-4.5)},{f(gy+.5)} {f(gx-15)},{f(gy-4)} Q{f(gx-4.5)},{f(gy-8.5)} {f(gx)},{f(gy-19)}Z",
        'none', O, 1.6)
    b += f'<circle cx="{f(gx)}" cy="{f(gy-4)}" r="7.5" fill="url(#gem)" stroke="{O}" stroke-width="1.6"/>'
    b += f'<ellipse cx="{f(gx-2.4)}" cy="{f(gy-6.6)}" rx="2.4" ry="1.4" fill="#fff" opacity=".9"/>'
    # guardian peeking over the lower-right of the ring
    hc = P(97, -36); rot = 28; sc = 1.32
    ra = math.radians(rot)
    ox, oy = -(-17 * sc) * math.sin(ra) * -1, (-17 * sc) * math.cos(ra)
    bx, by = hc[0] - (17 * sc) * math.sin(ra), hc[1] + (17 * sc) * math.cos(ra)
    b += g(beast(), bx, by, rot, sc)
    for a in (-17, -55):
        px, py = P(79, a)
        b += g(f'<ellipse cx="0" cy="0" rx="8" ry="6" fill="url(#fur)" stroke="{O}" stroke-width="1.8"/>' +
               path('M-2.6,3.4 L-2.6,.8 M2.6,3.4 L2.6,.8', 'none', O, 1.0, .7), px, py, -a - 90 + 180)
    # static sparkles
    b += star4(*P(100, 128), 4.5, '#ffffff') + star4(*P(102, 20), 3.5, '#fff4c8', .9) + star4(*P(96, 250), 3, '#ffe0f4', .9)
    # clouds layer (separate, drifts)
    cl = ''
    lx, ly = P(86, 216)
    cl += cloud([(lx - 26, ly + 8, 13), (lx - 8, ly - 3, 18), (lx + 12, ly + 3, 15), (lx + 28, ly + 12, 10), (lx - 2, ly + 14, 13)],
                '#fff6fb', '#7a3a8a', '#ffffff')
    cl += f'<path d="M{f(lx-34)},{f(ly+16)} Q{f(lx)},{f(ly+27)} {f(lx+34)},{f(ly+19)}" fill="none" stroke="#f3c6ea" stroke-width="3" opacity=".8"/>'
    rx_, ry_ = P(94, 40)
    cl += cloud([(rx_ - 11, ry_ + 3, 9), (rx_ + 2, ry_ - 3, 12), (rx_ + 14, ry_ + 3, 8.5)], '#f2f6ff', '#4a4a9a', '#ffffff', 1.8)
    # blink layer: closed eyes drawn over the open ones (opacity animated)
    lids = ('<ellipse cx="-7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/><ellipse cx="7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/>' +
            path('M-11,-18 Q-7.5,-15.2 -4,-18', 'none', '#4a2050', 1.8) + path('M4,-18 Q7.5,-15.2 11,-18', 'none', '#4a2050', 1.8))
    blink = g(lids, bx, by, rot, sc)
    return {'back': svg(back, defs), 'magic': svg(mc, defs), 'body': svg(b, defs), 'cloud': svg(cl, defs), 'blink': svg(blink, defs)}


ALL = [t1, t2, t3, t4, t5]

if __name__ == '__main__':
    import os, sys
    out = sys.argv[1] if len(sys.argv) > 1 else 'out'
    os.makedirs(out, exist_ok=True)
    for i, fn in enumerate(ALL, 1):
        for k, v in fn().items():
            open(f'{out}/t{i}-{k}.svg', 'w').write(v)
    print('ok')


def combine(layers, order):
    import re
    defs = ''
    body = ''
    for k in order:
        if k not in layers:
            continue
        s = layers[k]
        m = re.search(r'<defs>(.*?)</defs>(.*)</svg>$', s, re.S)
        if not defs:
            defs = m.group(1)
        body += m.group(2)
    return svg(body, defs)


def build(out):
    os.makedirs(out, exist_ok=True)
    for i, fn in enumerate(ALL, 1):
        L = fn()
        for k, v in L.items():
            open(f'{out}/t{i}-{k}.svg', 'w').write(v)
        open(f'{out}/t{i}-all.svg', 'w').write(combine(L, ['back', 'magic', 'body', 'fx', 'cloud']))


if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[2] == 'site':
    build(sys.argv[1])
