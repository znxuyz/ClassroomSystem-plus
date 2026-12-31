"""地下城各地區的場地模型。python3.13 -m pip install bpy 之後:
  python3.13 tools/blender/dungeon-regions/build.py <輸出資料夾> r1.mist r1.frost r2.lava r2.shadow r3.tide r3.clock r4.marsh r4.storm r4.archive r4.origin r5.common
產生的 region-*.js 放 guardian-art 的 site/arcade3d/(不進公開庫)"""
import os, sys, time, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rk import pack
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for spec in sys.argv[2:]:
    mod, fn = spec.split('.'); t = time.time(); ms = getattr(importlib.import_module(mod), fn)();
    meta, n = pack(ms, os.path.join(out, f'region-{fn}.js'), fn); print(fn, n // 1024, 'KB', round(time.time() - t, 1), 's', {m.name: (len(m.tri) // 3, m.tB // 3) for m in ms})
