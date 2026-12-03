#!/usr/bin/env python3
"""Compare old deployed embedded product images (commit 89decc1) with current live API images."""
import json, re, sqlite3, urllib.request, ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"

def api_get(path):
    req = urllib.request.Request(f"{API}{path}", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.loads(r.read())

# 1. Parse old embedded products from the old deployed HTML
html = open("/tmp/old-index.html", encoding="utf-8").read()
m = re.search(r'let products = (\[.*?\]);\n', html, re.S)
old_products = json.loads(m.group(1))
mc = re.search(r'let categories = (\[.*?\]);\n', html, re.S)
old_categories = json.loads(mc.group(1))
print(f"OLD deployed site: {len(old_products)} products, {len(old_categories)} categories\n")

# 2. Old SQLite DB (fd0820f) image URLs
conn = sqlite3.connect("/tmp/old.db")
cur = conn.cursor()
old_db = {}
for name, urls in cur.execute(
    "SELECT p.name, GROUP_CONCAT(pi.url, ' || ') FROM products p "
    "LEFT JOIN product_images pi ON pi.productId=p.id GROUP BY p.id"):
    old_db[name] = (urls or "").split(" || ") if urls else []
conn.close()

# 3. Current live API
cur_api = api_get("/products?limit=300")["products"]
print(f"CURRENT live API: {len(cur_api)} products\n")

old_by_name = {p["name"]: p for p in old_products}

for p in cur_api:
    name = p["name"]
    cur_imgs = [i["url"] for i in p.get("images", [])]
    oldp = old_by_name.get(name)
    if oldp is None:
        print(f"[NEW-PRODUCT-NO-OLD-DATA] {name}")
        print(f"    now : {cur_imgs}")
        continue
    old_imgs = [i["url"] for i in oldp.get("images", [])]
    same = old_imgs == cur_imgs
    tag = "SAME" if same else "CHANGED"
    print(f"[{tag}] {name}")
    if not same:
        for u in old_imgs:
            print(f"    old: {u}")
        for u in cur_imgs:
            print(f"    now: {u}")
print("\n--- products only in old deployed site ---")
cur_by_name = {p["name"] for p in cur_api}
for p in old_products:
    if p["name"] not in cur_by_name:
        print(f"[REMOVED-FROM-CURRENT] {p['name']}")
        for i in p.get("images", []):
            print(f"    old: {i['url']}")
