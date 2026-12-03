#!/usr/bin/env python3
"""Test all product image URLs and report which are dead."""
import sqlite3
import urllib.request
import ssl
import json
from urllib.parse import urlparse

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"

def check(url):
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA, "Referer": ""})
    try:
        with urllib.request.urlopen(req, timeout=15, context=ctx) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        # Some servers reject HEAD; try GET
        if e.code in (403, 405, 400):
            try:
                req2 = urllib.request.Request(url, headers={"User-Agent": UA, "Range": "bytes=0-100"})
                with urllib.request.urlopen(req2, timeout=15, context=ctx) as resp2:
                    return resp2.status
            except Exception as e2:
                return f"ERR {getattr(e2, 'code', str(e2)[:40])}"
        return f"ERR {e.code}"
    except Exception as e:
        return f"FAIL {str(e)[:40]}"

conn = sqlite3.connect("/home/z/my-project/db/custom.db")
cur = conn.cursor()
urls = [r[0] for r in cur.execute("SELECT DISTINCT url FROM product_images").fetchall()]
conn.close()

results = {}
for u in urls:
    status = check(u)
    host = urlparse(u).netloc
    results[u] = status
    print(f"{status:>12}  {host}{'' if status==200 else '  <- ' + u[:90]}")

ok = sum(1 for s in results.values() if s == 200)
print(f"\n=== OK: {ok}/{len(urls)}  Dead: {len(urls)-ok} ===")

# Save dead list
dead = {u: s for u, s in results.items() if s != 200}
with open("/tmp/dead_images.json", "w") as f:
    json.dump(dead, f, indent=2)
