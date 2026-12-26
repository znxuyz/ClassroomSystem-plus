"""v7: project-themed round frames for 守護獸學園 achievements (stay within r~94, face r 66)."""
import sys, os, math, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from frames5 import beast
from frames6 import svg6, lip, glints, combine6


def ring(r_fn, w_fn, fill, edge, sw, n=180):
    """closed annulus without a seam (evenodd)."""
    outer = [P(r_fn(i / n) + w_fn(i / n) / 2, 360 * i / n) for i in range(n)]
    inner = [P(r_fn(i / n) - w_fn(i / n) / 2, 360 * i / n) for i in range(n)]
    d = cr_path(outer, True) + cr_path(inner[::-1], True)
    return path(d, fill, edge, sw, extra=' fill-rule="evenodd"')


def shadow(r=72.6, w=13):
    return ring(lambda t: r + 1.0, lambda t: w, '#000000', None, None).replace('<path', '<path transform="translate(0,2.4)" opacity=".28"', 1)


def rimlight(r, a0, a1, col='#ffffff', w=1.4, op=.8):
    return path(strand(a0, a1, lambda t: r, lambda t: w * taper(t, .3, .3, .05), 60), col, None, None, op)


# ---------- six school sigils, drawn as vector strokes (centered at 0,0, size ~ s) ----------
def sig_rune(s, c, w):
    return path(f'M{-s*.3},{s*.55} L{-s*.3},{-s*.55} Q{s*.45},{-s*.55} {s*.4},{-s*.15} Q{s*.3},{s*.05} {-s*.3},{s*.05} L{s*.35},{s*.55}', 'none', c, w)


def sig_tarot(s, c, w):
    pts = []
    for k in range(12):
        r = s * (.58 if k % 2 == 0 else .24)
        a = math.radians(90 + 30 * k)
        pts.append((r * math.cos(a), -r * math.sin(a)))
    return path('M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + 'Z', c, c, w * .5)


def sig_iching(s, c, w):
    r = s * .52
    return (f'<circle r="{f(r)}" fill="none" stroke="{c}" stroke-width="{f(w)}"/>' +
            path(f'M0,{-r} A{r/2},{r/2} 0 0,1 0,0 A{r/2},{r/2} 0 0,0 0,{r}', 'none', c, w) +
            f'<circle cy="{f(-r/2)}" r="{f(w*.8)}" fill="{c}"/><circle cy="{f(r/2)}" r="{f(w*.8)}" fill="none" stroke="{c}" stroke-width="{f(w*.6)}"/>')


def sig_astro(s, c, w):
    return f'<circle r="{f(s*.5)}" fill="none" stroke="{c}" stroke-width="{f(w)}"/><circle r="{f(s*.14)}" fill="{c}"/>'


def sig_ganzhi(s, c, w):
    a = s * .42
    return path(f'M{-a},{-a} L{a},{-a} L{a},{a*.35} L{-a},{a*.35}Z M{-a},{-a*.32} L{a},{-a*.32} M0,{-a} L0,{a*1.35}', 'none', c, w)


def sig_alchemy(s, c, w):
    return (f'<circle cy="{f(-s*.05)}" r="{f(s*.22)}" fill="none" stroke="{c}" stroke-width="{f(w)}"/>' +
            path(f'M{-s*.26},{-s*.58} Q0,{-s*.3} {s*.26},{-s*.58}', 'none', c, w) +
            path(f'M0,{s*.17} L0,{s*.6} M{-s*.18},{s*.42} L{s*.18},{s*.42}', 'none', c, w))


SIGILS = [sig_rune, sig_tarot, sig_iching, sig_astro, sig_ganzhi, sig_alchemy]
SCHOOL_COL = ['#7fe3ff', '#ffd25a', '#f4f4f4', '#ff9a3c', '#ff6a5a', '#8af07a']


def sigil(k, x, y, s, c, w=1.3, rot=0):
    return g(SIGILS[k](s, c, w), x, y, rot)


def plate(x, y, r, fill, rim, edge):
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r+1)}" fill="{edge}"/>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fill}" stroke="{rim}" stroke-width="1.3"/>')


# ---------------------------------------------------------------- 1 bronze: 學園卷軸 + 學園徽章
def t1():
    O = '#3a1a0a'
    defs = (ring_grad('brz', 66, 79, ['#3a1a0a', '#8a4a20', '#f2b27a', '#c47a40', '#7a3c18', '#3a1a0a']) +
            ring_grad('parch', 66, 82, ['#b98e52', '#efd9a6', '#fff4d6', '#e8cf98', '#b48a4c']) +
            linear('shield', [(0, '#3f7fd8'), (1, '#1f4aa0')], 0, 0, 0, 1) +
            linear('rollg', [(0, '#c9a060'), (.5, '#fff0cc'), (1, '#a07838')], 0, 0, 1, 0) +
            linear('quillg', [(0, '#e8e2d4'), (.6, '#ffffff'), (1, '#d8d0c0')], 0, 0, 1, 0))
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#brz)', O, 2.2)
    b += rimlight(77.6, 150, 40, '#ffe6c8', 1.2, .8)
    b += path(centerline(0, 360, lambda t: 70.4, 160), 'none', '#5a2a10', .8, .6)
    b += path(strand(165, 15, lambda t: 75.4, lambda t: 2.2 * taper(t, .25, .25, .05), 50), '#ffe2c0', None, None, .7)
    for k in range(12):
        a = 15 + 30 * k
        if -170 < (a - 360 if a > 180 else a) < -20:
            continue
        x, y = P(72.6, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="1.7" fill="#ffd8a8" stroke="#5a2a10" stroke-width=".8"/>'
    # parchment scroll wrapping the lower arc
    a0, a1 = 200, 330
    rf = lambda t: 74 + 1.2 * math.sin(2 * math.pi * 1.5 * t)
    wf = lambda t: 13 * taper(t, .04, .04, .7)
    b += path(strand(a0, a1, rf, wf, 120), 'url(#parch)', '#6a4418', 1.8)
    for k in range(9):
        t = (k + 1) / 10
        a = a0 + (a1 - a0) * t
        if 255 < a < 285:
            continue
        r = rf(t)
        b += path(strand(a - 3.5, a + 3.5, lambda u, r=r: r + 2, lambda u: .8, 6), '#8a6630', None, None, .55)
        b += path(strand(a - 2.5, a + 2.2, lambda u, r=r: r - 2.2, lambda u: .7, 6), '#8a6630', None, None, .45)
    for a in (a0, a1):
        x, y = P(74, a)
        roll = (f'<rect x="-3.6" y="-9" width="7.2" height="18" rx="3.6" fill="url(#rollg)" stroke="#6a4418" stroke-width="1.5"/>'
                f'<ellipse cx="0" cy="-9" rx="3.6" ry="1.6" fill="#f3e0b4" stroke="#6a4418" stroke-width="1"/>')
        b += g(roll, x, y, -a + 90)
    b += lip('#2a1206', '#f6c08a')
    # quill pen tucked along the upper-right
    qx, qy = P(76, 52)
    quill = (path(blade(26, 7.5, bend=.06), 'url(#quillg)', '#5a4a3a', 1.4) +
             path(cr_path([(2, 0), (13, .8), (24, 1.9)], False), 'none', '#8a7a6a', .9, .9) +
             ''.join(path(f'M{f(6+3*i)},{f(.3+.1*i)} L{f(8.5+3*i)},{f(-2.4)}', 'none', '#c8bca8', .5, .8) for i in range(5)) +
             path('M0,0 L-5,1.2 L-1,-1.2Z', '#2a2a3a', None, None))
    b += g(quill, qx, qy, -52 - 90 + 12)
    # academy rosette ribbons behind the emblem
    rx, ry = P(76, 270)
    b += path(f'M{f(rx-4)},{f(ry+6)} L{f(rx-8)},{f(ry+15)} L{f(rx-4.5)},{f(ry+13)} L{f(rx-2)},{f(ry+16)}Z', '#c83a3a', '#5a1010', 1.1)
    b += path(f'M{f(rx+4)},{f(ry+6)} L{f(rx+8)},{f(ry+15)} L{f(rx+4.5)},{f(ry+13)} L{f(rx+2)},{f(ry+16)}Z', '#c83a3a', '#5a1010', 1.1)
    # academy emblem: blue shield with a guardian paw, on the bottom of the ring
    sx, sy = P(75, 270)
    sh = (path('M-9,-9 L9,-9 L9,1 Q9,9 0,12 Q-9,9 -9,1Z', 'url(#shield)', '#c48a2a', 2.2) +
          path('M-9,-9 L9,-9 L9,1 Q9,9 0,12 Q-9,9 -9,1Z', 'none', O, .8) +
          '<ellipse cx="0" cy="3" rx="3.4" ry="2.8" fill="#fff6e0"/>' +
          ''.join(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="1.4" ry="1.8" fill="#fff6e0"/>' for x, y in [(-3.6, -1.6), (-1.2, -3.6), (1.2, -3.6), (3.6, -1.6)]) +
          path('M-6,-7 L6,-7', 'none', '#ffffff', .9, .45) + star4(0, -12.5, 3.2, '#ffd25a', 1, .3))
    b += g(sh, sx, sy, 0)
    b += star4(*P(82, 120), 3, '#ffe9b0', .9) + star4(*P(83, 48), 2.4, '#ffffff', .8)
    return {'body': svg6(b, defs)}


# ---------------------------------------------------------------- 2 silver: 六派刻印 silver ring
def t2():
    O = '#1e2a52'
    defs = (ring_grad('silv', 66, 79, ['#2a3560', '#8792b8', '#eef2ff', '#c3cbe6', '#6a76a6', '#2a3360']) +
            radial('pl', [(0, '#2a3a78'), (1, '#121a40')], r=8, cx=0, cy=0) +
            linear('stone', [(0, '#a8b0c4'), (1, '#4a5270')], 0, 0, 1, 1))
    b = shadow() + ring(lambda t: 72.6 + wob(t, (.4, 5, 0)), lambda t: 12, 'url(#silv)', O, 2.2)
    b += rimlight(77.8, 150, 30, '#ffffff', 1.1, .85)
    b += '<circle cx="120" cy="120" r="72.6" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".55"/>'
    b += '<circle cx="120" cy="120" r="77.2" fill="none" stroke="#4a5888" stroke-width=".9" opacity=".7"/><circle cx="120" cy="120" r="68" fill="none" stroke="#4a5888" stroke-width=".9" opacity=".7"/>'
    for k in range(6):
        for a in (90 - 60 * k - 17, 90 - 60 * k - 43):
            x_, y_ = P(72.6, a)
            b += f'<circle cx="{f(x_)}" cy="{f(y_)}" r="1.5" fill="#f4f7ff" stroke="#4a5888" stroke-width=".7"/>'
    for k in range(6):
        for j in (-1, 1):
            a = 90 - 60 * k - 30 + 7 * j
            c1, c2, c3 = P(70.5, a + 1.8), P(72.6, a - 1.2), P(74.7, a + 1.8)
            b += path(f'M{f(c1[0])},{f(c1[1])} L{f(c2[0])},{f(c2[1])} L{f(c3[0])},{f(c3[1])}', 'none', '#4a5888', .9, .7)
    b += path(centerline(0, 360, lambda t: 72.6, 160), 'none', '#4a5888', .9, .5)
    b += path(strand(160, 20, lambda t: 76, lambda t: 2.3 * taper(t, .25, .25, .05), 50), '#ffffff', None, None, .8)
    b += lip('#141c40', '#e8eeff')
    fx = ''
    for k in range(6):
        a = 90 - 60 * k
        x, y = P(72.6, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="9.6" fill="none" stroke="{SCHOOL_COL[k]}" stroke-width="1.4" opacity=".75"/>'
        b += plate(x, y, 7.2, 'url(#pl)', '#dfe6ff', O)
        b += sigil(k, x, y, 9, '#bfe9ff', 1.2)
        b += path(f'M{f(x-5)},{f(y-2.6)} A5.6,5.6 0 0,1 {f(x+2.4)},{f(y-5.2)}', 'none', '#ffffff', .9, .55)
        fx += f'<circle cx="{f(x)}" cy="{f(y)}" r="6.4" fill="{SCHOOL_COL[k]}" opacity=".28"/>' + sigil(k, x, y, 9, '#ffffff', 1.5)
    # rune stone pendant hanging at lower-right
    px, py = P(80, -45)
    pend = (''.join(f'<ellipse cx="0" cy="{f(-9+2.2*i)}" rx="1" ry="1.3" fill="none" stroke="#c3cbe6" stroke-width=".9"/>' for i in range(3)) +
            path(cr_path([(-5, -4), (5, -5), (7, 3), (2, 9), (-5, 7), (-7, 1)]), 'url(#stone)', O, 1.6) +
            sigil(0, 0, 2, 7, '#7fe3ff', 1.1))
    b += g(pend, px, py, 20)
    b += glints([(76, 120, 2.2), (76, 60, 1.8), (75.5, -120, 1.6), (76, 200, 1.6)])
    b += star4(*P(84, 140), 3, '#ffffff', .9) + star4(*P(85, 30), 2.4, '#dff4ff', .85)
    return {'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 3 gold: 卡牌收藏 + 星塵
def card(x, y, rot, w=16, h=22, back='#5a2a8a', star='#ffd25a'):
    c = (f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="2.6" fill="url(#cardg)" stroke="#3a1206" stroke-width="1.6"/>'
         f'<rect x="{-w/2+2}" y="{-h/2+2}" width="{w-4}" height="{h-4}" rx="1.6" fill="{back}" stroke="#ffe7a0" stroke-width=".8"/>'
         + star4(0, 0, w * .32, star, 1, .3) + f'<circle r="{f(w*.09)}" fill="#fff"/>'
         + f'<path d="M{-w/2+2.6},{-h/2+3} L{-w/2+5.5},{-h/2+3}" stroke="#ffffff" stroke-width=".8" opacity=".7"/>')
    return g(c, x, y, rot)


def t3():
    O = '#5a2a06'
    defs = (ring_grad('gold', 66, 79, ['#6b3a0a', '#c98a1e', '#fff3b0', '#f2c14a', '#a5650f', '#5c300a']) +
            ring_grad('dustr', 70, 90, ['#ffe07a', '#fff6c8', '#ffd25a']) +
            linear('cardg', [(0, '#fff1a8'), (.5, '#e8a72a'), (1, '#a8620c')], 0, 0, 1, 1))
    b = ''
    rf = lambda t: 72.6 + wob(t, (0.6, 3, 0))
    b += shadow() + ring(rf, lambda t: 11.5 + wob(t, (1, 2, 1)), 'url(#gold)', O, 2.3)
    b += rimlight(77.6, 160, 30, '#fffbe0', 1.2, .85)
    b += path(centerline(0, 360, lambda t: 70.6, 160), 'none', '#7a4410', .8, .45)
    for k in range(24):
        x, y = P(74.6, 7.5 + 15 * k)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r=".9" fill="#7a4410" opacity=".5"/>'
    b += path(strand(165, 25, lambda t: 75.6, lambda t: 2.4 * taper(t, .25, .25, .05), 50), '#fffbe0', None, None, .85)
    # stardust stream sweeping over the upper-left
    dr = lambda t: 79 + 5 * math.sin(math.pi * t) + 1.5 * math.sin(2 * math.pi * 3 * t)
    b += path(strand(225, 45, dr, lambda t: 6 * taper(t, .25, .2, .05), 90), 'url(#dustr)', '#b8781a', .8, .7)
    b += path(strand(205, 95, lambda t: dr(t) - 2.5 - 2 * math.sin(math.pi * t), lambda t: 1.8 * taper(t, .3, .3, .05), 60), '#fff8d8', None, None, .8)
    b += glints([(75.5, 120, 2.6), (75, 40, 2), (74.5, 200, 1.8)])
    b += lip('#4a1804', '#ffe9a0')
    fx = ''
    import random
    rnd = random.Random(7)
    for i in range(60):
        t = i / 59
        a = 225 - 180 * t
        r = dr(t) + rnd.uniform(-3.2, 3.2)
        x, y = P(r, a)
        s = rnd.choice([.8, 1, 1.2, 1.5])
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s)}" fill="#fff3b0"/>'
        if i % 6 == 2:
            fx += star4(x, y, 3.8, '#ffffff', 1)
    b += star4(*P(84, 136), 4.4, '#fff8d8') + star4(*P(85, 92), 3.2, '#ffffff', .9)
    # three collection cards fanned at the lower-right
    for a, rot in [(-78, -40), (-14, 40)]:
        cx_, cy_ = P(76, a)
        b += g(path('M-5,0 Q-5,-4 -1,-4 Q2,-4 2,-1 Q2,1 0,1 M5,0 Q5,4 1,4 Q-2,4 -2,1', 'none', '#8a5a10', 2.6) + path('M-5,0 Q-5,-4 -1,-4 Q2,-4 2,-1 Q2,1 0,1 M5,0 Q5,4 1,4 Q-2,4 -2,1', 'none', '#ffe08a', 1.3), cx_, cy_, rot)
    for a, rot, back in [(-62, -28, '#3a3a9a'), (-46, -8, '#7a2a8a'), (-30, 14, '#9a2a3a')]:
        x_, y_ = P(76, a)
        b += g('<rect x="-8" y="-11" width="16" height="22" rx="2.6" fill="#000" opacity=".3"/>', x_ + 1.6, y_ + 2.2, rot)
        b += card(*P(76, a), rot - (-a - 90) * 0 + (a + 46) * .2 + 0, back=back)
    # stardust jar-coin at the bottom-left
    cx, cy = P(76, 236)
    b += f'<circle cx="{f(cx)}" cy="{f(cy)}" r="6.4" fill="url(#cardg)" stroke="{O}" stroke-width="1.6"/>' + star4(cx, cy, 4, '#fff8d8', 1, .3)
    return {'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 4 diamond: 地城傳送門 + 六派寶石
def t4():
    O = '#1a1450'
    defs = (ring_grad('portal', 66, 80, ['#1a0e4a', '#3a1e8a', '#6a3ad8', '#3a2aa0', '#1a1060']) +
            radial('halo', [(0, '#9f8cff', 0), (0.74, '#9f8cff', 0), (0.84, '#8fc8ff', .6), (0.93, '#b48cff', .25), (1, '#b48cff', 0)], r=90) +
            linear('key', [(0, '#c8c4e8'), (1, '#5a5690')], 0, 0, 1, 1) +
            radial('crownglow', [(0, '#bfefff', .9), (1, '#bfefff', 0)], r=11, cx=P(82, 90)[0], cy=P(82, 90)[1]) +
            radial('gemw', [(0, '#ffffff'), (.5, '#ffffff', .6), (1, '#ffffff', 0)], r=6))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    base = shadow(w=14) + ring(lambda t: 72.6, lambda t: 13, 'url(#portal)', O, 2.2) + rimlight(78.4, 150, 30, '#c8e8ff', 1.1, .8) + '<circle cx="120" cy="120" r="68.6" fill="none" stroke="#6ad0ff" stroke-width="3.4" opacity=".22"/>' + '<circle cx="120" cy="120" r="70.5" fill="none" stroke="#9ad8ff" stroke-width="1.2" opacity=".55"/>'
    # swirl layer (spins)
    sw = ''
    cols = ['#9ff0ff', '#d4b8ff', '#ffffff', '#6fd0ff']
    for i in range(14):
        a0 = 360 * i / 14
        r0 = 67.5 + (i % 4) * 2.4
        sw += path(strand(a0, a0 - 80, lambda t, r0=r0: r0 + 5 * t, lambda t: 3.0 * math.sin(math.pi * t) + .2, 30),
                   cols[i % 4], None, None, .95)
    # keystones + six school gems
    b = ''
    for k, a in enumerate([90, 0, -90, 180]):
        L = 15 if a == 90 else 11
        x, y = P(73, a)
        ks = path(f'M{-L*.45},{-6.5} L{L*.45},{-6.5} L{L*.32},{6.5} L{-L*.32},{6.5}Z', 'url(#key)', O, 1.6) + \
            path(f'M{-L*.36},{-4.8} L{L*.36},{-4.8}', 'none', '#ffffff', .8, .6)
        b += g(ks, x, y, -a + 90 + 180)
        b += sigil([0, 3, 4, 1][k], x, y, 6, '#d8ecff', .9)
    # crystal crown on the top keystone
    from frames5 import shard
    cx_, cy_ = P(82, 90)
    b += f'<circle cx="{f(cx_)}" cy="{f(cy_)}" r="11" fill="url(#crownglow)"/>'
    for a, L, W_, spr in [(98, 10, 6.5, -22), (82, 10, 6.5, 22), (105, 7, 5, -34), (75, 7, 5, 34), (90, 14, 8.5, 0)]:
        b += shard(*P(78.5, a), -a + spr, L, W_)
    for a, L, W_, spr in [(226, 11, 7, -4), (238, 8, 5.5, 14), (214, 7.5, 5, -18)]:
        b += shard(*P(77, a), -a + spr, L, W_)
    b += '<circle cx="120" cy="120" r="79" fill="none" stroke="#8fe8ff" stroke-width=".9" opacity=".8"/>'
    for k in range(6):
        a = 60 - 60 * k
        x, y = P(73, a + 30 * 0 + (0 if k % 2 else 0))
        x, y = P(73, 60 - 60 * k + 30)
        c = SCHOOL_COL[k]
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="4.6" fill="{c}" stroke="{O}" stroke-width="1.5"/>'
        b += f'<circle cx="{f(x-1.3)}" cy="{f(y-1.3)}" r="1.5" fill="#fff" opacity=".9"/>'
    b += lip('#0e0838', '#d8ccff')
    b += star4(*P(84, 44), 5.5, '#ffffff') + star4(*P(84, 140), 3, '#e8e0ff', .9) + star4(*P(84, -40), 2.6, '#dff', .85) + star4(*P(85, 220), 2.6, '#ffffff', .85)
    return {'back': svg6(back, defs), 'base': svg6(base, defs), 'magic': svg6(sw, defs), 'body': svg6(b, defs)}


# ---------------------------------------------------------------- 5 legend: 起源之光 + 六派魔法陣 + 守護獸
def t5():
    O = '#4a1a40'
    defs = (ring_grad('dawn', 66, 79, ['#7a2a50', '#e8783a', '#fff6d8', '#ffd27a', '#e85a8a', '#5a1a40']) +
            radial('halo', [(0, '#ffe0b0', 0), (0.74, '#ffe0b0', 0), (0.84, '#ffc0d8', .65), (0.94, '#ffd27a', .25), (1, '#ffd27a', 0)], r=90) +
            radial('sun', [(0, '#ffffff'), (.45, '#fff2a0'), (.85, '#ff9a3a'), (1, '#c8401a')], r=8, cx=-2, cy=-2) +
            linear('horn', [(0, '#fff3b0'), (1, '#e0a030')], 0, 0, 0, 1) +
            radial('fur', [(0, '#fffaf2'), (0.7, '#ffeedd'), (1, '#f5d2c0')], r=24, cx=-4, cy=-22) +
            linear('rib1', [(0, '#ff7ac8'), (0.5, '#c67bff'), (1, '#6f8cff')], 0, 0, 1, 1) +
            linear('rib2', [(0, '#6ee8ff'), (0.5, '#fff2a0'), (1, '#ffb36a')], 1, 0, 0, 1))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    mc = '<g fill="none" stroke="#ffe7a0" stroke-linecap="round">'
    mc += '<circle cx="120" cy="120" r="88" stroke-width="1.1" opacity=".85"/><circle cx="120" cy="120" r="81.5" stroke-width=".7" opacity=".7"/>'
    mc += '</g>'
    for k in range(6):
        a = 90 - 60 * k + 30
        x, y = P(84.8, a)
        mc += sigil(k, x, y, 6.4, '#ffe7a0', 1.0, rot=-a + 90)
        for d in (-12, 12):
            x2, y2 = P(84.8, a + d)
            mc += f'<circle cx="{f(x2)}" cy="{f(y2)}" r=".9" fill="#ffe7a0" opacity=".8"/>'
    b = ''
    # short sun rays between ring and magic circle
    for k in range(24):
        a = 360 * k / 24 + 7.5
        L = 6 if k % 2 else 3.6
        p1, p2, p3 = P(78, a - 2.2), P(78 + L, a), P(78, a + 2.2)
        b += path(f'M{f(p1[0])},{f(p1[1])} L{f(p2[0])},{f(p2[1])} L{f(p3[0])},{f(p3[1])}Z', '#ffe3a0', None, None, .8)
    b += shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#dawn)', O, 2.2)
    b += rimlight(77.6, 150, 30, '#ffffff', 1.1, .85)
    b += '<circle cx="120" cy="120" r="69.2" fill="none" stroke="#ffd27a" stroke-width=".7" stroke-dasharray="2 2.6" opacity=".8"/>'
    def rib(a0, a1, r0, amp, ph, w, fill):
        rf = lambda t: r0 + amp * math.sin(2 * math.pi * 1.5 * t + ph)
        wf = lambda t: w * (0.25 + 0.75 * abs(math.cos(2 * math.pi * 2.0 * t + ph))) * taper(t, .06, .06, .2)
        hf = lambda t: rf(t) + w * .18
        hw = lambda t: 1.4 * abs(math.cos(2 * math.pi * 2.0 * t + ph)) * taper(t, .1, .1, .05)
        return path(strand(a0, a1, rf, wf, 160), fill, O, 1.5) + path(strand(a0, a1, hf, hw, 160), '#ffffff', None, None, .6)
    b += rib(150, 150 - 290, 73.5, 3, 0, 9, 'url(#rib1)')
    b += rib(-30, -30 + 290, 73, 3, 1.6, 8, 'url(#rib2)')
    b += path(strand(160, 20, lambda t: 76, lambda t: 2.3 * taper(t, .25, .25, .05), 50), '#ffffff', None, None, .85)
    b += path(strand(-20, -160, lambda t: 69.6, lambda t: 1.6 * taper(t, .25, .25, .05), 50), '#ffe8b0', None, None, .6)
    b += glints([(75.5, 120, 2.4), (75, 40, 1.9), (75, 200, 1.7)])
    b += lip('#3a0e2a', '#fff0d0')
    # origin sun at the top
    gx, gy = P(75, 90)
    for k in range(8):
        a = 22.5 + 45 * k
        L = 12 if k % 2 == 0 else 8
        p1 = (gx + 2.6 * math.cos(math.radians(a - 90)), gy - 2.6 * math.sin(math.radians(a - 90)))
        p2 = (gx + L * math.cos(math.radians(a)), gy - L * math.sin(math.radians(a)))
        p3 = (gx + 2.6 * math.cos(math.radians(a + 90)), gy - 2.6 * math.sin(math.radians(a + 90)))
        b += path(f'M{f(p1[0])},{f(p1[1])} L{f(p2[0])},{f(p2[1])} L{f(p3[0])},{f(p3[1])}Z', '#ffe39a', O, .9)
    b += f'<circle cx="{f(gx)}" cy="{f(gy)}" r="9" fill="none" stroke="#ffe39a" stroke-width="1.4"/>'
    b += f'<circle cx="{f(gx)}" cy="{f(gy)}" r="7" fill="url(#sun)" stroke="{O}" stroke-width="1.5"/>'
    b += f'<ellipse cx="{f(gx-2)}" cy="{f(gy-2.4)}" rx="2" ry="1.2" fill="#fff" opacity=".9"/>'
    # guardian peeking at the lower-right
    hc = P(70, -42); rot = 40; sc = .78
    ra = math.radians(rot)
    bx, by = hc[0] - (17 * sc) * math.sin(ra), hc[1] + (17 * sc) * math.cos(ra)
    b += g(beast(), bx, by, rot, sc)
    for a in (-24, -61):
        px, py = P(73, a)
        b += g(f'<ellipse cx="0" cy="0" rx="6.4" ry="4.8" fill="url(#fur)" stroke="{O}" stroke-width="1.5"/>' +
               path('M-1.8,2.3 L-1.8,.5 M1.8,2.3 L1.8,.5', 'none', O, .8, .7), px, py, -a + 90)
    # stardust sparkles on the left
    for r, a, s in [(80, 160, 3.6), (82, 196, 2.6), (79, 222, 3), (83, 140, 2.2)]:
        b += star4(*P(r, a), s, '#ffffff', .95)
    lx, ly = P(70, 214)
    b += cloud([(lx - 13, ly + 4, 7), (lx - 3, ly - 2, 9), (lx + 8, ly + 2.5, 7.5), (lx + 2, ly + 7, 6.5)], '#fff6fb', '#7a3a6a', '#ffffff', 1.7)
    lids = ('<ellipse cx="-7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/><ellipse cx="7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/>' +
            path('M-11,-18 Q-7.5,-15.2 -4,-18', 'none', '#4a2050', 1.8) + path('M4,-18 Q7.5,-15.2 11,-18', 'none', '#4a2050', 1.8))
    blink = g(lids, bx, by, rot, sc)
    return {'back': svg6(back, defs), 'magic': svg6(mc, defs), 'body': svg6(b, defs), 'blink': svg6(blink, defs)}


ALL = [t1, t2, t3, t4, t5]

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i, fn in enumerate(ALL, 1):
        L = fn()
        for k, v in L.items():
            open(f'{out}/t{i}-{k}.svg', 'w').write(v)
        open(f'{out}/t{i}-all.svg', 'w').write(combine6(L, ['back', 'base', 'magic', 'body', 'fx']))
    print('ok')
