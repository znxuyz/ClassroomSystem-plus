"""v11: frames10 + directional light/shade overlay on every main ring (painted look)."""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frames10 as F10
import frames9 as F9
from frames6 import combine6

DIR = ('<linearGradient id="dirlight" gradientUnits="userSpaceOnUse" x1="52" y1="40" x2="188" y2="200">'
       '<stop offset="0" stop-color="#ffffff" stop-opacity=".42"/><stop offset=".38" stop-color="#ffffff" stop-opacity="0"/>'
       '<stop offset=".62" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".38"/></linearGradient>')


def light(svgs):
    out = {}
    for k, s in svgs.items():
        if k in ('body', 'base'):
            m = None
            for mm in re.finditer(r'<path d="([^"]+)" fill="[^"]+" stroke="[^"]+" stroke-width="[^"]+"[^>]*fill-rule="evenodd"/>', s):
                m = mm; break
            if m:
                ov = f'<path d="{m.group(1)}" fill="url(#dirlight)" fill-rule="evenodd"/>'
                s = s[:m.end()] + ov + s[m.end():]
        s = s.replace('<defs>', '<defs>' + DIR, 1)
        out[k] = s
    return out


ORDER = F10.ORDER
if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    jobs = [(f't{i}', fn) for i, fn in enumerate(F9.ALL[:4], 1)] + [(f'L-{n}', fn) for n, fn in F10.LEGENDS.items()]
    for name, fn in jobs:
        L = light(fn())
        hit = sum('dirlight' in v for v in L.values())
        for k, v in L.items():
            open(f'{out}/{name}-{k}.svg', 'w').write(v)
        open(f'{out}/{name}-all.svg', 'w').write(combine6(L, ORDER))
        print(name, 'overlay', hit)
