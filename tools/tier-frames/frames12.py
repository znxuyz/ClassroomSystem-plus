"""v12: adds legend frames for the new achievements (tower120, cgSet2) and builds the game asset set."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from frames6 import svg6, lip, glints, combine6
import frames10 as F10
import frames11 as F11
import frames9 as F9
from frames9 import ring, shadow, rimlight, sigil, card
from frames10 import halo, sig_circle


def L_tower120():
    O = '#0a1236'
    defs = (ring_grad('night', 66, 79, ['#060a24', '#1a2a6a', '#5a7ae8', '#22348a', '#080e2e']) +
            halo('halo', '#8aa8ff', '#c08aff') +
            linear('step', [(0, '#dfe6ff'), (1, '#6a78b8')], 0, 0, 1, 1) +
            linear('spire', [(0, '#eef2ff'), (.5, '#9aa8e0'), (1, '#4a5898')], 0, 0, 1, 0) +
            radial('win', [(0, '#ffffff'), (.4, '#bfe6ff'), (1, '#6a4aff')], r=4))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#c8d4ff')
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#night)', O, 2.2) + rimlight(77.6, 150, 30, '#c8d4ff', 1.1, .8)
    # spiral stairs climbing around the ring
    for i in range(22):
        t = i / 21
        a = -120 + 330 * t
        r = 70 + 6.5 * t
        x, y = P(r, a)
        s = 2.2 + 1.2 * t
        b += g(f'<rect x="{-s}" y="{-s*.6}" width="{2*s}" height="{1.2*s}" rx=".5" fill="url(#step)" stroke="{O}" stroke-width=".7"/>', x, y, -a + 90)
    b += lip('#04081c', '#c8d4ff')
    # tower spire at the top with a glowing portal window
    tx, ty = P(73, 90)
    tw = (path('M-6,8 L-5,-6 L0,-13 L5,-6 L6,8Z', 'url(#spire)', O, 1.6) +
          path('M-7,8 L7,8 L6,11 L-6,11Z', '#6a78b8', O, 1.2) +
          '<ellipse cx="0" cy="-1" rx="2.4" ry="3.4" fill="url(#win)" stroke="#0a1236" stroke-width=".8"/>' +
          path('M-5,-6 L5,-6', 'none', '#ffffff', .7, .6) + star4(0, -15, 2.8, '#ffffff', 1))
    b += g(tw, tx, ty, 0)
    for r, a, s in [(84, 140, 3.2), (85, 40, 2.6), (84, 200, 2.4), (84, -30, 2.2), (83, -90, 2.6)]:
        b += star4(*P(r, a), s, '#e8eeff', .95)
    fx = ''.join(star4(*P(84, a), 4, '#ffffff', 1) for a in (112, 68, 170, 10))
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


def L_cgSet2():
    O = '#2a0a3a'
    defs = (ring_grad('royal', 66, 79, ['#2a0a3a', '#7a2aa0', '#f0c8ff', '#b060d8', '#3a1050']) +
            halo('halo', '#ffd27a', '#d08aff') +
            linear('cardg', [(0, '#fff1a8'), (.5, '#e8a72a'), (1, '#a8620c')], 0, 0, 1, 1) +
            linear('page', [(0, '#fffaf0'), (1, '#e8dcc4')], 0, 0, 0, 1) +
            linear('cover', [(0, '#9a3ac8'), (1, '#4a1070')], 0, 0, 0, 1))
    back = '<circle cx="120" cy="120" r="90" fill="url(#halo)"/>'
    magic = sig_circle('#ffe7a0')
    b = shadow() + ring(lambda t: 72.6, lambda t: 11.5, 'url(#royal)', O, 2.2) + rimlight(77.6, 150, 30, '#ffe8ff', 1.1, .8)
    for k in range(16):
        x, y = P(72.6, 11.25 + 22.5 * k)
        b += star4(x, y, 1.8, '#ffe39a', .9)
    b += lip('#14041e', '#ffd8ff')
    # open album at the top
    ax, ay = P(77, 90)
    album = (path('M-16,-6 Q-8,-10 0,-6 Q8,-10 16,-6 L16,7 Q8,3 0,7 Q-8,3 -16,7Z', 'url(#cover)', O, 1.6) +
             path('M-14,-5 Q-7,-8.4 0,-5 L0,5 Q-7,1.6 -14,5Z', 'url(#page)', '#6a4a2a', .8) +
             path('M14,-5 Q7,-8.4 0,-5 L0,5 Q7,1.6 14,5Z', 'url(#page)', '#6a4a2a', .8) +
             ''.join(f'<rect x="{x}" y="{y}" width="3.2" height="4.2" rx=".6" fill="{c}"/>' for x, y, c in
                     [(-12, -4.6, '#5a6ae8'), (-8, -5.4, '#e85a7a'), (-4, -5.4, '#f2c14a'), (1, -5.4, '#7a2aa0'), (5, -5.4, '#3ab8a0'), (9, -4.6, '#e8a72a')]))
    b += g(album, ax, ay, 0)
    # two card fans, lower-left and lower-right
    for base_a, sgn in ((-50, 1), (-130, -1)):
        for j, (da, rot) in enumerate([(-10, -22), (0, 0), (10, 22)]):
            a = base_a + da * sgn
            x_, y_ = P(77, a)
            rr = rot * sgn + (-a - 90) * .15
            b += g('<rect x="-7" y="-9.5" width="14" height="19" rx="2.2" fill="#000" opacity=".3"/>', x_ + 1.4, y_ + 2, rr)
            b += card(x_, y_, rr, w=14, h=19, back=['#3a3a9a', '#7a2a8a', '#9a2a3a'][j])
    for r, a, s in [(84, 160, 3), (84, 20, 2.6), (85, 200, 2.4), (84, -20, 2.2)]:
        b += star4(*P(r, a), s, '#ffffff', .95)
    fx = ''.join(star4(*P(84, a), 3.8, '#fff6d0', 1) for a in (120, 60, 180, 0))
    return {'back': svg6(back, defs), 'magic': svg6(magic, defs), 'body': svg6(b, defs), 'fx': svg6(fx, defs)}


LEGENDS = dict(F10.LEGENDS)
LEGENDS.update({'tower120': L_tower120, 'cgSet2': L_cgSet2})
ORDER = F10.ORDER

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    jobs = [(f't{i}', fn) for i, fn in enumerate(F9.ALL[:4], 1)] + [(f'L-{n}', fn) for n, fn in LEGENDS.items()]
    for name, fn in jobs:
        L = F11.light(fn())
        for k, v in L.items():
            open(f'{out}/{name}-{k}.svg', 'w').write(v)
        open(f'{out}/{name}-all.svg', 'w').write(combine6(L, ORDER))
        print(name, ','.join(sorted(L)))
