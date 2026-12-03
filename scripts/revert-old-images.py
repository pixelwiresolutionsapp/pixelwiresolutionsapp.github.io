#!/usr/bin/env python3
"""
Revert product images to the ORIGINAL user-approved images.

The previous session replaced images for 13 products with image-search photos.
This script restores the original state:
  1. Restore original image FILES into docs/download/images/
     (from /tmp/my-project/docs/download/images/ old snapshot and
      /home/z/my-project/download/images/ July originals)
  2. Restore original image URL sets in the Neon DB (via live API) using the
     exact embedded data from the last deployed site the user approved
     (commit 89decc1 -> /tmp/old-index.html), EXCEPT products whose old
     URLs were dead (Octave z-cdn) which keep working images.
  3. Mirror the same URL sets into local SQLite.
  4. Verify: every self-hosted URL referenced by the API must exist as a file.
"""
import json, re, os, shutil, sqlite3, uuid, urllib.request, ssl, hashlib

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
BASE = "/home/z/my-project"
DOCS_IMG = os.path.join(BASE, "docs", "download", "images")
SNAPSHOT_IMG = "/tmp/my-project/docs/download/images"
ORIGINAL_IMG = os.path.join(BASE, "download", "images")

# ---- products whose old URLs were DEAD (blank) -> keep current working images
KEEP_CURRENT = {"Octave III Backpack"}

def magic_ok(path):
    with open(path, "rb") as f:
        head = f.read(8)
    return (head.startswith(b"\xff\xd8") or head.startswith(b"\x89PNG")
            or head[:4] == b"RIFF" or head[:3] == b"GIF")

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

# ---------------------------------------------------------------- phase 1
def restore_files():
    # original files: filename -> source dir
    from_snapshot = [
        "ethernet-1.jpeg", "ethernet-2.jpeg",
        "laptop-stand-1.jpeg", "laptop-stand-2.jpeg", "laptop-stand-3.jpeg",
        "printer-1.jpeg", "printer-2.jpeg", "printer-3.jpeg",
        "rack-1.jpeg",
        "scanner-4.jpg", "scanner-5.jpg", "scanner-6.jpg", "scanner-7.jpg",
        "stand-1.jpeg", "stand-2.jpeg", "stand-3.jpeg", "stand-4.jpeg", "stand-5.jpeg",
        "usb-hub-1.jpeg", "usb-hub-2.jpeg", "usb-hub-3.jpeg",
        "wifi-ext-1.jpeg", "wifi-ext-2.jpeg", "wifi-ext-3.jpeg",
    ]
    from_original = [
        "scanner-1.jpg", "scanner-2.jpg", "scanner-3.jpg",
        "pick-1.jpg", "pick-2.jpg",
        "volt-1.jpg", "volt-2.jpg",
        "charger-1.jpg", "charger-2.jpg", "charger-3.jpg",
        "mouse-1.jpg", "mouse-2.jpg", "mouse-3.jpg",
    ]
    delete_new = [
        "pick-3.jpg", "volt-3.jpg",
        "ethernet-1.png", "ethernet-2.jpg", "ethernet-3.jpg",
        "laptop-stand-1.jpg", "laptop-stand-2.jpg", "laptop-stand-3.jpg",
        "printer-1.jpg", "printer-2.jpg", "printer-3.jpg",
        "rack-2.jpg", "rack-3.jpg",
        "stand-1.jpg", "stand-2.jpg", "stand-3.jpg",
        "usb-hub-1.jpg", "usb-hub-2.jpg", "usb-hub-3.jpg",
        "wifi-ext-1.jpg", "wifi-ext-2.jpg", "wifi-ext-3.jpg",
    ]

    print("=== PHASE 1: restore original image files ===")
    restored = 0
    for name, src_dir in ([(n, SNAPSHOT_IMG) for n in from_snapshot]
                          + [(n, ORIGINAL_IMG) for n in from_original]):
        src = os.path.join(src_dir, name)
        dst = os.path.join(DOCS_IMG, name)
        if not os.path.exists(src):
            print(f"  MISSING SOURCE: {src}")
            continue
        shutil.copy2(src, dst)
        ok = magic_ok(dst)
        restored += 1
        print(f"  restored {name} <- {src_dir}  ({os.path.getsize(dst)//1024}KB) magic={'OK' if ok else 'BAD'}")
        if not ok:
            raise SystemExit(f"BAD IMAGE MAGIC: {dst}")

    for name in delete_new:
        p = os.path.join(DOCS_IMG, name)
        if os.path.exists(p):
            os.remove(p)
            print(f"  removed leftover new file {name}")
    print(f"  -> {restored} original files restored, {len(delete_new)} new leftovers removed\n")

# ---------------------------------------------------------------- phase 2
def load_old_embedded():
    html = open("/tmp/old-index.html", encoding="utf-8").read()
    m = re.search(r'let products = (\[.*?\]);\n', html, re.S)
    return json.loads(m.group(1))

def revert_neon():
    print("=== PHASE 2: revert Neon DB image URLs via API ===")
    old_products = load_old_embedded()
    products = api_get("/products?limit=300")["products"]
    cur_by_name = {p["name"]: p for p in products}

    updated, skipped, notfound = [], [], []
    for oldp in old_products:
        name = oldp["name"]
        old_imgs = oldp.get("images", [])
        if not old_imgs:
            continue
        p = cur_by_name.get(name)
        if not p:
            notfound.append(name)
            continue
        if name in KEEP_CURRENT:
            skipped.append(name)
            continue
        cur_urls = [i["url"] for i in p.get("images", [])]
        old_urls = [i["url"] for i in old_imgs]
        if cur_urls == old_urls:
            skipped.append(name)
            continue
        imgs = [{"url": i["url"], "alt": i.get("alt") or name,
                 "sortOrder": i.get("sortOrder", idx), "isPrimary": bool(i.get("isPrimary", idx == 0))}
                for idx, i in enumerate(old_imgs)]
        payload = {
            "name": p["name"], "model": p["model"], "price": p["price"],
            "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
            "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
            "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
            "images": imgs,
        }
        api_put(f"/products/{p['id']}", payload)
        updated.append(name)
        print(f"  API reverted: {name} -> {len(imgs)} original images")
    print(f"  updated={len(updated)} skipped(already-ok/kept)={len(skipped)} not-in-api={notfound}\n")

# ---------------------------------------------------------------- phase 3
def mirror_sqlite():
    print("=== PHASE 3: mirror original URLs into SQLite ===")
    old_products = load_old_embedded()
    conn = sqlite3.connect(os.path.join(BASE, "db", "custom.db"))
    cur = conn.cursor()
    done, missing = 0, []
    for oldp in old_products:
        name = oldp["name"]
        row = cur.execute("SELECT id FROM products WHERE name=?", (name,)).fetchone()
        if not row:
            missing.append(name)
            continue
        pid = row[0]
        cur.execute("DELETE FROM product_images WHERE productId=?", (pid,))
        for idx, i in enumerate(oldp.get("images", [])):
            cur.execute(
                "INSERT INTO product_images (id, productId, url, alt, sortOrder, isPrimary) VALUES (?,?,?,?,?,?)",
                (uuid.uuid4().hex, pid, i["url"], i.get("alt") or name,
                 i.get("sortOrder", idx), 1 if i.get("isPrimary", idx == 0) else 0))
        done += 1
    conn.commit()
    total = cur.execute("SELECT count(*) FROM product_images").fetchone()[0]
    conn.close()
    print(f"  {done} products mirrored, {total} image rows total, not-in-sqlite={missing}\n")

# ---------------------------------------------------------------- phase 4
def verify():
    print("=== PHASE 4: verify ===")
    old_products = {p["name"]: p for p in load_old_embedded()}
    products = api_get("/products?limit=300")["products"]
    problems = []
    for p in products:
        name = p["name"]
        for img in p.get("images", []):
            url = img["url"]
            if "pixelwiresolutionsapp.github.io/download/images/" in url:
                fname = url.rsplit("/", 1)[1]
                fpath = os.path.join(DOCS_IMG, fname)
                if not os.path.exists(fpath):
                    problems.append(f"FILE MISSING for {name}: {fname}")
            elif "chatglm" in url:
                problems.append(f"DEAD z-cdn URL remains for {name}: {url}")
        oldp = old_products.get(name)
        if oldp and name not in KEEP_CURRENT and oldp.get("images"):
            cur_urls = [i["url"] for i in p.get("images", [])]
            old_urls = [i["url"] for i in oldp["images"]]
            if cur_urls != old_urls:
                problems.append(f"NOT REVERTED: {name}")
    if problems:
        print("  PROBLEMS:")
        for x in problems:
            print(f"    {x}")
        raise SystemExit(1)
    print("  All products match the original deployed image sets;")
    print("  every self-hosted URL has a local file; no dead z-cdn URLs remain.")

if __name__ == "__main__":
    restore_files()
    revert_neon()
    mirror_sqlite()
    verify()
