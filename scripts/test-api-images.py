#!/usr/bin/env python3
"""Test image URLs returned by the live API and find dead ones."""
import json
import urllib.request
import ssl
from urllib.parse import urlparse

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"

def check(url):
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=15, context=ctx) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        if e.code in (403, 405, 400):
            try:
                req2 = urllib.request.Request(url, headers={"User-Agent": UA, "Range": "bytes=0-100"})
                with urllib.request.urlopen(req2, timeout=15, context=ctx) as resp2:
                    return resp2.status
            except Exception as e2:
                return f"ERR {getattr(e2, 'code', str(e2)[:30])}"
        return f"ERR {e.code}"
    except Exception as e:
        return f"FAIL {str(e)[:30]}"

req = urllib.request.Request(f"{API}/products?limit=300", headers={"User-Agent": UA})
with urllib.request.urlopen(req, timeout=30, context=ctx) as resp:
    data = json.loads(resp.read())

products = data["products"]
print(f"API products: {len(products)}")

urls = {}
for p in products:
    for img in p.get("images", []):
        u = img["url"]
        if u not in urls:
            urls[u] = []
        urls[u].append(p["name"])

dead = {}
for u, prods in urls.items():
    status = check(u)
    if status != 200:
        dead[u] = (status, prods)
        print(f"DEAD {status}: {u[:90]}")
        for pn in prods[:3]:
            print(f"    used by: {pn}")

print(f"\n=== API images: {len(urls)} unique, {len(dead)} dead ===")

# Also list self-hosted URLs and verify they point at real files locally
import os
base = "/home/z/my-project/docs"
missing_local = []
for u in urls:
    if "pixelwiresolutionsapp.github.io" in u:
        path = u.replace("https://pixelwiresolutionsapp.github.io/", "")
        if not os.path.exists(os.path.join(base, path)):
            missing_local.append(u)
print(f"Self-hosted URLs with NO local file: {len(missing_local)}")
for u in missing_local:
    print(f"   {u}")

with open("/tmp/api_dead_images.json", "w") as f:
    json.dump({u: {"status": s, "products": p} for u, (s, p) in dead.items()}, f, indent=2)
