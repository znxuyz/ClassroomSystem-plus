#!/usr/bin/env python3
"""從提示詞 JSON（docs/美術提示詞/卡牌收藏/*.json）做出卡包資料 packs/Y1-01.json。

    python3 tools/build_packs.py ../../美術提示詞/卡牌收藏/第1年1-3月.json

卡包資料只放伺服器要的：卡名、一句說明、等級。提示詞不放進去。
"""
import json, sys, pathlib

out = pathlib.Path(__file__).resolve().parent.parent / 'packs'
out.mkdir(exist_ok=True)
for src in sys.argv[1:]:
    for p in json.load(open(src, encoding='utf-8')):
        cards = {}
        for c in p['cards']:
            no = 'X' if c['tier'] == 'H' else c['no']
            cards[no] = {'tier': c['tier'], 'name': c['name'], 'zh': c.get('zh', '')}
            if c.get('dualKind'):
                cards[no]['dual'] = c['dualKind']
        data = {'code': p['code'], 'name': p['name'], 'style': p.get('style', ''),
                'dual': p.get('dual', ''), 'ver': 1, 'cards': cards}
        f = out / (p['code'] + '.json')
        if f.exists():   # 保留原本的版本號，圖換過時自己把 ver 加 1
            data['ver'] = json.load(open(f, encoding='utf-8')).get('ver', 1)
        f.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
        print('寫好', f.name, len(cards), '張')
