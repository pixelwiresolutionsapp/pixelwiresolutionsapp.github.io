#!/usr/bin/env python3
"""Check every image URL on the live site + API products; report dead ones per product."""
import json, re, urllib.request, ssl, socket

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(12)
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}

API = 'https://temporary-snappy-beryl-va7pr0z.vercel.app/api'

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

def check_url(url):
    """Return (status, final_url_ok). GET with Range to avoid huge downloads."""
    try:
        req = urllib.request.Request(url, headers={**UA, 'Range': 'bytes=0-64'})
        with urllib.request.urlopen(req, context=ctx) as r:
            code = r.getcode()
            ctype = r.headers.get('Content-Type', '')
            body = r.read(8)
            return (code, ctype, body[:8].hex())
    except urllib.error.HTTPError as e:
        return (e.code, '', b'')
    except Exception as e:
        return (str(e)[:60], '', b'')

# 1) live API products
try:
    data = json.loads(get(API + '/products?limit=300').decode())
    products = data if isinstance(data, list) else data.get('products') or data.get('data') or []
except Exception as e:
    print('API fetch failed:', e)
    raise SystemExit(1)

print(f'API returned {len(products)} products\n')

dead = {}
for p in products:
    name = p.get('name', '?')
    imgs = p.get('images') or []
    if isinstance(imgs, str):
        try: imgs = json.loads(imgs)
        except Exception: imgs = [imgs]
    urls = []
    for im in imgs:
        if isinstance(im, dict):
            u = im.get('url') or im.get('src')
            if u: urls.append(u)
        elif isinstance(im, str):
            urls.append(im)
    bad = []
    for u in urls:
        code, ctype, magic = check_url(u)
        ok = (code == 200 or code == 206)
        img_ok = ok and any(magic.startswith(m) for m in ('ffd8', '8950', '4749', '5249'))
        if not (ok and img_ok):
            bad.append((u, code, magic))
    if bad:
        dead[name] = bad
        print(f'DEAD [{name}]:')
        for u, code, magic in bad:
            print(f'   {code} {magic} {u[:140]}')
    else:
        print(f'ok   [{name}] ({len(urls)} imgs)')

print(f'\n=== SUMMARY: {len(dead)} products with dead images ===')
for name in dead:
    print(' -', name)

with open('/tmp/dead-images.json', 'w') as f:
    json.dump(dead, f, indent=2)
