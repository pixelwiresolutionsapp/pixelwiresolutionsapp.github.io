#!/usr/bin/env python3
"""
Install the USER-PROVIDED images for the 6 blank products ONLY.
- Updates Neon via live API PUT /products/[id]
- Mirrors into local SQLite db/custom.db
- Does NOT touch any other product (all restored originals stay untouched)
"""
import json, sqlite3, uuid, urllib.request, ssl, os

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
BASE = "/home/z/my-project"
DOCS_IMG = os.path.join(BASE, "docs", "download", "images")
SQLITE = os.path.join(BASE, "db", "custom.db")
GH = "https://pixelwiresolutionsapp.github.io/download/images/"

# product id -> list of new image filenames (exact files verified on disk)
PLAN = {
    "cmvwzraqr0001l0041zykvkto": [  # Xtech - USB cable - 5 pin Micro-USB Type B
        "xtech-micro-usb-1.png", "xtech-micro-usb-2.jpg", "xtech-micro-usb-3.jpg"],
    "cmvx9ue4g0001l104217r5zic": [  # Xtech - Serial cable - 15 cm
        "xtech-serial-cable-1.jpg", "xtech-serial-cable-2.jpg", "xtech-serial-cable-3.jpg"],
    "cmvxaggyu0002l6044mlqdcsp": [  # AccessPRO - Jack Converter Adapter
        "accesspro-jack-1.jpg", "accesspro-jack-2.jpg"],
    "cmvxb6ixe0001jz047wv6xtbf": [  # Custom America Cash Drawer
        "custom-cash-drawer-1.jpg", "custom-cash-drawer-2.jpg"],
    "cmvxc7r460009l604gbdzxku7": [  # Custom - Trek 15.6" Touch Monitor Stand
        "custom-trek-stand-1.jpg", "custom-trek-stand-2.jpg"],
    "cmvxbkwrs0003jz04evsywcrn": [  # Epson - Black - print ribbon
        "epson-erc38-1.jpg", "epson-erc38-2.jpg"],
}

def api_get(path):
    req = urllib.request.Request(f"{API}{path}", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.loads(r.read())

def api_put(path, data):
    req = urllib.request.Request(
        f"{API}{path}", data=json.dumps(data).encode(),
        headers={"User-Agent": UA, "Content-Type": "application/json"}, method="PUT")
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.loads(r.read())

# safety: every planned file must exist on disk and be non-trivial
for pid, files in PLAN.items():
    for fn in files:
        p = os.path.join(DOCS_IMG, fn)
        assert os.path.exists(p), f"MISSING FILE: {fn}"
        assert os.path.getsize(p) > 2000, f"FILE TOO SMALL: {fn}"
print("All planned image files verified on disk.")

products = api_get("/products?limit=300")["products"]
by_id = {p["id"]: p for p in products}

updated = []
for pid, files in PLAN.items():
    p = by_id.get(pid)
    assert p, f"product {pid} not found"
    name = p["name"]
    imgs = [{
        "url": GH + fn,
        "alt": name.strip(),
        "sortOrder": i,
        "isPrimary": i == 0,
    } for i, fn in enumerate(files)]
    payload = {
        "name": p["name"], "model": p["model"], "price": p["price"],
        "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
        "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
        "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
        "images": imgs,
    }
    api_put(f"/products/{pid}", payload)
    updated.append((pid, name, files))
    print(f"API updated: {name} -> {len(files)} new images")

# ---- mirror into SQLite (match by name; ids may differ between DBs)
con = sqlite3.connect(SQLITE)
cur = con.cursor()
for pid, name, files in updated:
    row = cur.execute("SELECT id FROM products WHERE name = ?", (name,)).fetchone()
    if not row:
        print(f"SQLITE: product not found by name, skipping: {name}")
        continue
    spid = row[0]
    cur.execute("DELETE FROM product_images WHERE productId=?", (spid,))
    for i, fn in enumerate(files):
        cur.execute(
            "INSERT INTO product_images (id, productId, url, alt, sortOrder, isPrimary) VALUES (?,?,?,?,?,?)",
            (uuid.uuid4().hex, spid, GH + fn, name.strip(), i, 1 if i == 0 else 0))
    print(f"SQLite mirrored: {name}")
con.commit(); con.close()

# ---- verify: read back from API
print("\nVerification (read back from API):")
prods2 = api_get("/products?limit=300")["products"]
ok = True
for pid, name, files in updated:
    p2 = next(x for x in prods2 if x["id"] == pid)
    urls = [i["url"] for i in p2["images"]]
    expect = [GH + f for f in files]
    status = "OK" if urls == expect else "MISMATCH"
    if status != "OK":
        ok = False
        print(f"  {status}: {name}: {urls}")
    else:
        print(f"  OK: {name} ({len(urls)} imgs)")
print("\nDONE" if ok else "\nFAILURES PRESENT")
