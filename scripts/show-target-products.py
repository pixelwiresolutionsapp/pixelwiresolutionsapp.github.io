#!/usr/bin/env python3
"""Show current image URLs of the 6 products the user wants fixed."""
import json, urllib.request, ssl

ctx = ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

API = 'https://temporary-snappy-beryl-va7pr0z.vercel.app/api'
data = json.loads(get(API + '/products?limit=300').decode())
products = data if isinstance(data, list) else data.get('products') or data.get('data') or []

TARGETS = ['usb cable - 5 pin micro-usb', 'serial cable - 15 cm', 'jack converter',
           'cash drawer', 'trek 15.6', 'print ribbon']

with open('/tmp/products_all.json', 'w') as f:
    json.dump(products, f, indent=2)

for p in products:
    name = p.get('name','')
    if any(t in name.lower() for t in TARGETS):
        print('='*90)
        print('ID:', p.get('id'))
        print('NAME:', name)
        print('SLUG:', p.get('slug'))
        imgs = p.get('images') or []
        for i, im in enumerate(imgs):
            if isinstance(im, dict):
                print(f'  img{i}: url={im.get("url")}')
                print(f'         alt={im.get("alt")} primary={im.get("isPrimary")} sort={im.get("sortOrder")}')
            else:
                print(f'  img{i}: {im}')
