"""v10: tier frames t1..t4 (from frames9) + one unique legend frame per legend achievement."""
import sys, os, math, re, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from frames5 import beast, leaf as leaf0
from frames6 import svg6, lip, glints, combine6
import frames9 as F9
from frames9 import ring, shadow, rimlight, sigil, SCHOOL_COL, card

FUR = "radial('fur', [(0, '#fffaf2'), (0.7, '#ffeedd'), (1, '#f5d2c0')], r=24, cx=-4, cy=-22)"


def halo(id_, c1, c2):
    return radial(id_, [(0, c1, 0), (0.74, c1, 0), (0.84, c1, .62), (0.94, c2, .25), (1, c2, 0)], r=90)


def sig_circle(col='#ffe7a0', r1=88, r2=81.5):
    mc = f'<g fill="none" stroke="{col}" stroke-linecap="round"><circle cx="120" cy="120" r="{r1}" stroke-width="1.1" opacity=".85"/><circle cx="120" cy="120" r="{r2}" stroke-width=".7" opacity=".7"/></g>'
    for k in range(6):
        a = 90 - 60 * k + 30
        x, y = P((r1 + r2) / 2 + .1, a)
        mc += sigil(k, x, y, 6.2, col, 1.0, rot=-a + 90)
        for d in (-12, 12):
            x2, y2 = P((r1 + r2) / 2, a + d)
            mc += f'<circle cx="{f(x2)}" cy="{f(y2)}" r=".9" fill="{col}" opacity=".8"/>'
    return mc


def lids_at(bx, by, rot, sc):
    lids = ('<ellipse cx="-7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/><ellipse cx="7.5" cy="-18" rx="4.6" ry="5.4" fill="#fff6ec"/>' +
            path('M-11,-18 Q-7.5,-15.2 -4,-18', 'none', '#4a2050', 1.8) + path('M4,-18 Q7.5,-15.2 11,-18', 'none', '#4a2050', 1.8))
    return g(lids, bx, by, rot, sc)


# ---------------------------------------------------------------- 深淵獵首: abyss dragon coiling the ring
def L_deep12():
    O = '#081a24'
    defs = (ring_grad('abyss', 66, 79, ['#04121a', '#0e3a4a', '#2a8aa0', '#12485a', '#06202a']) +
            halo('halo', '#5ae0d0', '#6a4aff') +
            linear('scale', [(0, '#2a7a8a'), (.5, '#5ad8c8'), (1, '#1a4a6a')], 0, 0, 0, 1) +
            ring_grad('belly', 64, 84, ['#c8f0e0', '#f4fff6', '#a8e0d0']) +
            linear('drh', [(0, '#7ae8d8'), (1, '#1a5a6a')], 0, 0, 1, 1))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#9ff6ea')
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#abyss)', O, 2.2) + rimlight(77.6, 150, 30, '#9ff6ea', 1.1, .7)
    # twelve hunter marks (one for each new boss)
    for k in range(12):
        x, y = P(72.6, 15 + 30 * k)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="1.5" fill="#7af0e0" stroke="{O}" stroke-width=".6"/>'
    b += lip('#02080c', '#7ae8d8')
    # dragon body weaving over the ring, tail at lower-left, head at upper-right
    a0, a1 = 250, 52
    rf = lambda t: 74 + 5.5 * math.sin(2 * math.pi * 1.25 * t + 1.2)
    wf = lambda t: (3 + 7 * t ** .7) * (1 if t < .93 else 1)
    b += path(strand(a0, a1, rf, wf, 140), 'url(#scale)', O, 2.0)
    b += path(strand(a0, a1, lambda t: rf(t) - wf(t) * .22, lambda t: wf(t) * .38, 140), 'url(#belly)', None, None, .85)
    for i in range(1, 26):
        t = i / 26
        a = a0 + (a1 - a0) * t
        r = rf(t); w = wf(t)
        p0, p1, p2 = P(r + w * .45, a + 2), P(r + w * .1, a), P(r + w * .45, a - 2)
        b += path(f'M{f(p0[0])},{f(p0[1])} Q{f(p1[0])},{f(p1[1])} {f(p2[0])},{f(p2[1])}', 'none', '#0a2a36', .8, .7)
        if i % 2 == 0 and t > .15:
            q0, q1, q2 = P(r + w / 2, a + 2.2), P(r + w / 2 + 2.8 + 1.5 * t, a + .5), P(r + w / 2, a - 1.4)
            b += path(f'M{f(q0[0])},{f(q0[1])} L{f(q1[0])},{f(q1[1])} L{f(q2[0])},{f(q2[1])}Z', '#8af0e0', O, .9)
    # head
    hx, hy = P(76, 46)
    head = (path(cr_path([(-4, -7), (8, -8), (17, -4), (20, 0), (17, 3), (8, 6), (-4, 7), (-7, 0)]), 'url(#drh)', O, 1.8) +
            path('M8,2 L18,1.5', 'none', O, 1.0) +
            path(cr_path([(0, -6), (-5, -12), (-9, -15), (-4, -10), (2, -7)]), '#e8fff8', O, 1.3) +
            path(cr_path([(5, -7), (3, -13), (1, -16), (6, -11), (9, -8)]), '#e8fff8', O, 1.2) +
            '<ellipse cx="9" cy="-2.6" rx="2.4" ry="1.6" fill="#fff36a" stroke="#081a24" stroke-width=".7"/>'
            '<ellipse cx="9.4" cy="-2.6" rx=".7" ry="1.3" fill="#081a24"/>'
            + path('M-6,4 Q-11,8 -13,5', 'none', '#9ff6ea', 1.1, .8))
    b += g(head, hx, hy, -46 - 90 - 10)
    b += star4(*P(84, 150), 3, '#ffffff', .9) + star4(*P(84, -40), 2.6, '#dffff8', .85) + star4(*P(85, 200), 2.4, '#ffffff', .85)
    fx = ''.join(f'<circle cx="{f(P(72.6, 15 + 30 * k)[0])}" cy="{f(P(72.6, 15 + 30 * k)[1])}" r="2.6" fill="#7af0e0" opacity=".55"/>' for k in range(12))
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 完美評價 SSS: laurel + crown + banner
def L_gradeSSS():
    O = '#4a2a06'
    defs = (ring_grad('gold', 66, 79, ['#6b3a0a', '#c98a1e', '#fff3b0', '#f2c14a', '#a5650f', '#5c300a']) +
            halo('halo', '#ffe08a', '#ff9ad8') +
            linear('lau', [(0, '#ffe58a'), (.6, '#e8a72a'), (1, '#a8620c')], 0, 0, 1, 0) +
            linear('ban', [(0, '#e8304a'), (1, '#a01830')], 0, 0, 0, 1) +
            radial('gemr', [(0, '#ffffff'), (.4, '#ff9ab0'), (1, '#b0102a')], r=4, cx=-1, cy=-1) +
            linear('goldL', [(0, '#fff6c0'), (.45, '#f2c14a'), (1, '#a5650f')], 0, 0, 0, 1))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#ffe7a0')
    b = ''
    for k in range(32):
        a = 360 * k / 32 + 5.6
        L = 7 if k % 2 else 4
        p1, p2, p3 = P(77, a - 2), P(77 + L, a), P(77, a + 2)
        b += path(f'M{f(p1[0])},{f(p1[1])} L{f(p2[0])},{f(p2[1])} L{f(p3[0])},{f(p3[1])}Z', '#ffe9a0', None, None, .75)
    b += shadow() + ring(lambda t: 72.6, lambda t: 11, 'url(#gold)', O, 2.2) + rimlight(77.4, 150, 30, '#fffbe0', 1.2, .85)
    for a in (0, 180):
        x, y = P(72.6, a)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="4" fill="url(#gemr)" stroke="{O}" stroke-width="1.3"/><circle cx="{f(x-1.2)}" cy="{f(y-1.2)}" r="1.1" fill="#fff"/>'
    b += lip('#3a1804', '#ffe9a0')
    # golden laurel: two branches from the bottom up to the top
    for side in (1, -1):
        for i in range(10):
            a = -90 + side * (16 + 15 * i)
            a = a if side > 0 else a
            L = 15 - i * .5
            x, y = P(77, a)
            rot = -a + (-70 if side > 0 else 70)
            b += g(path(blade(L, L * .48, bend=.1 * side), 'url(#lau)', O, 1.2) +
                   path(f'M{f(L*.15)},0 L{f(L*.8)},{f(.06*L*side)}', 'none', '#fff3c0', .7, .7), x, y, rot)
    # crown on top
    cx, cy = P(80, 90)
    crown = (path('M-11,4 L-12,-6 L-6,-1 L0,-10 L6,-1 L12,-6 L11,4Z', 'url(#goldL)', O, 1.6) +
             '<rect x="-11" y="3" width="22" height="4" rx="1.5" fill="url(#goldL)" stroke="#4a2a06" stroke-width="1.4"/>' +
             '<circle cx="0" cy="-10" r="1.8" fill="#fff6c8" stroke="#4a2a06" stroke-width=".8"/>' +
             '<circle cx="0" cy="5" r="2" fill="url(#gemr)"/>')
    b += g(crown, cx, cy, 0)
    # six full stars (six scoring parts)
    for k in range(6):
        a = 90 - 18 * (k - 2.5)
        if abs(a - 90) < 12:
            a += 20 * (1 if a > 90 else -1)
        b += star4(*P(84, a), 3.2, '#fff7c8', 1)
    # SSS ribbon at the bottom
    bx, by = P(78, -90)
    ban = (path('M-26,-3 L-20,-5 L-20,6 L-26,4 L-23,1Z', '#a01830', O, 1.2) + path('M26,-3 L20,-5 L20,6 L26,4 L23,1Z', '#a01830', O, 1.2) +
           path('M-21,-6 Q0,-1 21,-6 L21,5 Q0,10 -21,5Z', 'url(#ban)', O, 1.6) +
           path('M-19,-3.6 Q0,1 19,-3.6', 'none', '#ff9ab0', .8, .7) +
           '<text x="0" y="5" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="10.5" fill="#fff6c8" stroke="#5a0a18" stroke-width=".7" paint-order="stroke">SSS</text>')
    b += g(ban, bx, by + 1, 0)
    fx = ''.join(star4(*P(84, a), 4.6, '#ffffff', .9) for a in (126, 54, 140, 40))
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 隱藏真身: shadow ring, hidden card, eye
def L_cgH():
    O = '#14061e'
    defs = (ring_grad('shade', 66, 79, ['#0a0214', '#3a1660', '#9a5ae8', '#4a1a7a', '#12041e']) +
            halo('halo', '#c07aff', '#3ae0ff') +
            linear('cardg', [(0, '#f0d8ff'), (.5, '#9a5ae8'), (1, '#3a1660')], 0, 0, 1, 1) +
            radial('eye', [(0, '#ffffff'), (.3, '#f8e07a'), (.7, '#c040ff'), (1, '#3a0a5a')], r=6) +
            radial('eyeglow', [(0, '#e0a0ff', .7), (1, '#e0a0ff', 0)], r=14, cx=P(77, 90)[0], cy=P(77, 90)[1]))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#e0c8ff')
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#shade)', O, 2.2) + rimlight(77.6, 150, 30, '#e8d0ff', 1.1, .8)
    # iridescent thread
    b += path(strand(200, -160, lambda t: 72.6 + 3.5 * math.sin(2 * math.pi * 3 * t), lambda t: 1.3, 220), '#7ae8ff', None, None, .6)
    b += lip('#06010c', '#e0c8ff')
    # smoke wisps on the left
    for a0, r0, w in [(240, 76, 7.5), (205, 79, 6.5), (168, 77, 5.5), (130, 78, 4.5)]:
        b += path(strand(a0, a0 - 38, lambda t, r0=r0: r0 + 4 * math.sin(math.pi * t), lambda t, w=w: w * math.sin(math.pi * t) + .2, 30), '#b48aff', None, None, .45)
    # watching eye on top
    ex, ey = P(77, 90)
    eye = (path('M-13,0 Q0,-10 13,0 Q0,10 -13,0Z', '#1a0a2a', '#e0c8ff', 1.6) +
           '<circle r="5.6" fill="url(#eye)"/><ellipse rx="1.4" ry="4" fill="#14061e"/>' +
           '<circle cx="-2" cy="-2" r="1.2" fill="#fff"/>' +
           path('M-15,-4 L-18,-7 M15,-4 L18,-7 M0,-9 L0,-13 M-8,-7 L-10,-11 M8,-7 L10,-11', 'none', '#e0c8ff', 1.2, .9))
    b += f'<circle cx="{f(ex)}" cy="{f(ey)}" r="14" fill="url(#eyeglow)"/>' + g(eye, ex, ey, 0, 1.18)
    # the hidden card at lower-right
    for a, rot, back_ in [(-56, -30, '#2a0a4a'), (-38, -8, '#2a0a4a')]:
        x_, y_ = P(77, a)
        b += g('<rect x="-9" y="-12" width="18" height="24" rx="2.6" fill="#000" opacity=".35"/>', x_ + 1.6, y_ + 2.2, rot)
        c = ('<rect x="-9" y="-12" width="18" height="24" rx="2.8" fill="url(#cardg)" stroke="#14061e" stroke-width="1.7"/>'
             '<rect x="-7" y="-10" width="14" height="20" rx="1.8" fill="#1a0a2a" stroke="#e0c8ff" stroke-width=".8"/>'
             '<text x="0" y="5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#f8e07a">?</text>')
        b += g(c, x_, y_, rot)
    for r, a, s in [(84, 140, 3.2), (85, 30, 2.6), (84, 200, 2.4), (83, -10, 2)]:
        b += star4(*P(r, a), s, '#f4e8ff', .95)
    fx = path(strand(200, -160, lambda t: 72.6 + 3.5 * math.sin(2 * math.pi * 3 * t), lambda t: 2.4, 220), '#bff4ff', None, None, .55)
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


# ---------------------------------------------------------------- 傳說之獸 (school): guardian hugging the bottom, leafy crown
def L_exp600():
    O = '#3a2a10'
    defs = (ring_grad('warm', 66, 79, ['#6a3a10', '#e89a3a', '#fff4d0', '#ffd27a', '#c07a2a', '#5a300e']) +
            halo('halo', '#ffe7a0', '#9ae87a') +
            linear('leaf', [(0, '#3d8a2c'), (0.55, '#79c043'), (1, '#c2f07a')], 0, 0, 1, 0) +
            linear('horn', [(0, '#fff3b0'), (1, '#e0a030')], 0, 0, 0, 1) + radial('fur', [(0, '#fffaf2'), (0.7, '#ffeedd'), (1, '#f5d2c0')], r=24, cx=-4, cy=-22))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = ''
    for k in range(24):
        a = 360 * k / 24
        x, y = P(85.5, a)
        magic += (star4(x, y, 1.8, '#fff3b0', .85) if k % 2 else
                  ''.join(f'<ellipse cx="{f(x+dx)}" cy="{f(y+dy)}" rx=".9" ry="1.1" fill="#fff3b0" opacity=".85"/>' for dx, dy in [(-1.6, -1.2), (0, -2), (1.6, -1.2)]) +
                  f'<ellipse cx="{f(x)}" cy="{f(y+.6)}" rx="1.6" ry="1.3" fill="#fff3b0" opacity=".85"/>')
    magic += '<circle cx="120" cy="120" r="88.6" fill="none" stroke="#fff3b0" stroke-width=".8" opacity=".7"/>'
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#warm)', O, 2.2) + rimlight(77.6, 150, 30, '#ffffff', 1.1, .85)
    b += lip('#2a1606', '#fff0c8')
    # leafy crown over the top
    from frames6 import leaf
    for i, a in enumerate(range(150, 25, -11)):
        s = 15 - abs(a - 90) / 12
        b += leaf(*P(77, a), -a + (62 if i % 2 else -62), s, s * .55)
    for a in (118, 90, 62):
        b += bubble(*P(81, a), 2.8, '#7a1a3a', '#ff7aa8', '#ffe0ea', 1.0)
    # guardian hugging the bottom of the ring
    bx, by = P(76, -90)
    b += g(beast(), bx, by + 10, 0, .84)
    for a in (-112, -68):
        px, py = P(73, a)
        b += g(f'<ellipse cx="0" cy="0" rx="6.6" ry="5" fill="url(#fur)" stroke="{O}" stroke-width="1.5"/>' +
               path('M-1.8,2.4 L-1.8,.5 M1.8,2.4 L1.8,.5', 'none', O, .8, .7), px, py, -a + 90)
    for r, a, s in [(84, 200, 3), (84, -20, 2.6), (85, 160, 2.4), (84, 20, 2.2)]:
        b += star4(*P(r, a), s, '#ffffff', .95)
    blink = lids_at(bx, by + 10, 0, .84)
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'blink': svg6(blink, defs)}


# ---------------------------------------------------------------- 戰紀名將 (school): honeycomb ring, banner, crown
def L_war5():
    O = '#4a2a06'
    defs = (radial('hex', [(0, '#fff4b0'), (.6, '#ffc23a'), (1, '#c8780a')], r=6) +
            halo('halo', '#ffd25a', '#ff8a3a') +
            linear('flag', [(0, '#3a7ae8'), (1, '#1a3aa0')], 0, 0, 1, 0) +
            ring_grad('gold', 66, 79, ['#6b3a0a', '#c98a1e', '#fff3b0', '#f2c14a', '#a5650f', '#5c300a']) +
            linear('goldL', [(0, '#fff6c0'), (.45, '#f2c14a'), (1, '#a5650f')], 0, 0, 0, 1))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#ffe7a0')
    b = shadow() + ring(lambda t: 72.6, lambda t: 12, '#c8901a', O, 2.2)
    # honeycomb cells around the ring
    n = 30
    for i in range(n):
        a = 360 * i / n
        for rr, off in ((69.6, 0), (75.6, 6)):
            x, y = P(rr, a + off)
            hs = 3.4
            pts = [(x + hs * math.cos(math.radians(60 * k + a)), y - hs * math.sin(math.radians(60 * k + a))) for k in range(6)]
            b += path('M' + ' L'.join(f'{f(px)},{f(py)}' for px, py in pts) + 'Z', 'url(#hex)', '#6a3a08', .9)
    b += rimlight(78.6, 150, 30, '#fff6c8', 1.0, .8)
    b += lip('#3a1804', '#ffe9a0')
    # honey drips at the bottom
    for a, L in [(-100, 5), (-86, 7), (-74, 4.5)]:
        x, y = P(76, a)
        b += path(f'M{f(x-2.4)},{f(y-1)} Q{f(x-2.4)},{f(y+L)} {f(x)},{f(y+L+2)} Q{f(x+2.4)},{f(y+L)} {f(x+2.4)},{f(y-1)}Z', '#ffc23a', '#8a4a08', 1.0)
        b += f'<ellipse cx="{f(x-.8)}" cy="{f(y+L-1)}" rx=".8" ry="1.4" fill="#fff6c8"/>'
    # general banner at upper-left
    fx_, fy_ = P(73, 138)
    flag = (path('M0,10 L0,-16', 'none', '#5a3a1a', 2.0) + '<circle cx="0" cy="-17" r="1.8" fill="url(#hex)" stroke="#4a2a06" stroke-width=".8"/>' +
            path('M0,-15 L14,-12 L11,-8 L14,-4 L0,-6Z', 'url(#flag)', '#0a1a50', 1.3) + star4(6, -9.6, 2.6, '#ffe39a', 1, .3))
    b += g(flag, fx_, fy_, -20)
    # crown at the top
    cx, cy = P(80, 90)
    crown = (path('M-10,4 L-11,-5 L-5,-1 L0,-9 L5,-1 L11,-5 L10,4Z', 'url(#goldL)', O, 1.6) +
             '<rect x="-10" y="3" width="20" height="3.6" rx="1.4" fill="url(#goldL)" stroke="#4a2a06" stroke-width="1.3"/>')
    b += g(crown, cx, cy, 0)
    # little bee mascot at the right
    bx, by = P(82, -10)
    bee = ('<ellipse rx="6" ry="4.6" fill="#ffd23a" stroke="#3a2a06" stroke-width="1.3"/>' +
           path('M-1.5,-4.4 L-1.5,4.4 M2,-4 L2,4', 'none', '#3a2a06', 1.6) +
           '<ellipse cx="-2" cy="-6" rx="3.4" ry="2.4" fill="#e8f6ff" stroke="#3a2a06" stroke-width=".8" opacity=".9"/>' +
           '<ellipse cx="2.4" cy="-6.2" rx="3" ry="2.2" fill="#e8f6ff" stroke="#3a2a06" stroke-width=".8" opacity=".9"/>' +
           '<circle cx="4.4" cy="-.8" r=".9" fill="#3a2a06"/>')
    b += g(bee, bx, by, -15, 1.35)
    fx = ''.join(star4(*P(84, a), 3.6, '#ffffff', .95) for a in (60, 120, 20, 200))
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


def L_f100():
    return F9.t5()


LEGENDS = {'f100': L_f100, 'deep12': L_deep12, 'gradeSSS': L_gradeSSS, 'cgH': L_cgH, 'exp600': L_exp600, 'war5': L_war5}
ORDER = ['back', 'base', 'magic', 'body', 'fx']

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i, fn in enumerate(F9.ALL[:4], 1):
        L = fn()
        for k, v in L.items():
            open(f'{out}/t{i}-{k}.svg', 'w').write(v)
        open(f'{out}/t{i}-all.svg', 'w').write(combine6(L, ORDER))
    for name, fn in LEGENDS.items():
        L = fn()
        for k, v in L.items():
            open(f'{out}/L-{name}-{k}.svg', 'w').write(v)
        open(f'{out}/L-{name}-all.svg', 'w').write(combine6(L, ORDER))
        print(name, sorted(L))
    print('ok')
