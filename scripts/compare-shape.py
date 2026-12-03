#!/usr/bin/env python3
"""Compare embedded JSON data-shape of a NEW product (blank images) vs an OLD product (works)."""
import json, re, urllib.request, ssl

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
UA = {'User-Agent': 'Mozilla/5.0'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

html = get('https://pixelwiresolutionsapp.github.io/?v=20261203b').decode('utf-8', 'replace')
m = re.search(r'let\s+products\s*=\s*(\[.*?\]);', html, re.DOTALL)
prods = json.loads(m.group(1))

new_p = next(p for p in prods if 'Serial cable' in (p.get('name') or ''))
old_p = next(p for p in prods if 'Grey Backpack Berna' in (p.get('name') or ''))

def shape(p, label):
    print('='*70)
    print(label, '-', p.get('name'))
    for k, v in p.items():
        if k == 'images':
            print(f'  images: list of {len(v)}')
            print('   [0]:', json.dumps(v[0])[:200])
        elif isinstance(v, dict):
            print(f'  {k}: dict keys={list(v.keys())[:8]}')
        else:
            s = str(v)
            print(f'  {k}: {type(v).__name__} = {s[:80]}')

shape(new_p, 'NEW (blank?):')
shape(old_p, 'OLD (works):')
