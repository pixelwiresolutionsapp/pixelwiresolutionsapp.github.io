#!/usr/bin/env python3
"""
Attach the newly downloaded images to the 9 products that previously had no
images. Updates the Neon DB (via live API) and mirrors into local SQLite
when the product exists there.
"""
import json, os, urllib.request, ssl, sqlite3, uuid

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
SITE = "https://pixelwiresolutionsapp.github.io/download/images"
BASE = "/home/z/my-project"
IMG_DIR = os.path.join(BASE, "docs", "download", "images")

# keyword (lowercase, checked in order) -> image slug
SLUG_MAP = [
    ("trek", "trek-monitor"),
    ("hdmi", "hdmi-switch"),
    ("serial cable", "serial-cable"),
    ("accesspro", "jack-converter"),
    ("micro-usb", "micro-usb"),
    ("ds2278", "zebra-scanner"),
    ("cash drawer", "cash-drawer"),
    ("ribbon", "epson-ribbon"),
    ("elo", "elo-monitor"),
]

def slug_for(name):
    low = name.lower()
    for kw, slug in SLUG_MAP:
        if kw in low:
            return slug
    return None

def files_for_slug(slug):
    out = []
    for n in (1, 2, 3):
        for ext in (".jpg", ".png", ".jpeg"):
            p = os.path.join(IMG_DIR, f"{slug}-{n}{ext}")
            if os.path.exists(p) and os.path.getsize(p) > 5000:
                out.append(f"{slug}-{n}{ext}")
                break
    return out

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

def main():
    products = api_get("/products?limit=300")["products"]
    no_image = [p for p in products if not p.get("images")]
    print(f"Products with no images: {len(no_image)}")

    updated, unmapped = [], []
    for p in no_image:
        slug = slug_for(p["name"])
        if not slug:
            unmapped.append(p["name"])
            continue
        files = files_for_slug(slug)
        if not files:
            unmapped.append(f"{p['name']} (no files for {slug})")
            continue
        imgs = [{"url": f"{SITE}/{f}", "alt": p["name"].strip(), "sortOrder": i, "isPrimary": i == 0}
                for i, f in enumerate(files)]
        payload = {
            "name": p["name"], "model": p["model"], "price": p["price"],
            "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
            "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
            "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
            "images": imgs,
        }
        api_put(f"/products/{p['id']}", payload)
        updated.append((p["name"], files))
        print(f"  API updated: {p['name']!r} -> {files}")

    if unmapped:
        print(f"  UNMAPPED (left as-is): {unmapped}")

    # mirror into SQLite where the product exists
    conn = sqlite3.connect(os.path.join(BASE, "db", "custom.db"))
    cur = conn.cursor()
    mirrored = 0
    for name, files in updated:
        row = cur.execute("SELECT id FROM products WHERE name=?", (name,)).fetchone()
        if not row:
            continue
        pid = row[0]
        cur.execute("DELETE FROM product_images WHERE productId=?", (pid,))
        for i, f in enumerate(files):
            cur.execute(
                "INSERT INTO product_images (id, productId, url, alt, sortOrder, isPrimary) VALUES (?,?,?,?,?,?)",
                (uuid.uuid4().hex, pid, f"{SITE}/{f}", name.strip(), i, 1 if i == 0 else 0))
        mirrored += 1
    conn.commit()
    conn.close()
    print(f"SQLite mirrored: {mirrored}")

    # verify
    products2 = api_get("/products?limit=300")["products"]
    still = [p["name"] for p in products2 if not p.get("images")]
    print(f"Products still without images after update: {still if still else 'NONE'}")

if __name__ == "__main__":
    main()
