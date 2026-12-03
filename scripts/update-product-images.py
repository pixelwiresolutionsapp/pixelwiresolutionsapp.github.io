#!/usr/bin/env python3
"""
Update image URLs in the Neon DB (via live API) and local SQLite for all
products whose images were not visible. New images are self-hosted at
https://pixelwiresolutionsapp.github.io/download/images/
"""
import json
import urllib.request
import ssl
import sqlite3

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
SITE = "https://pixelwiresolutionsapp.github.io/download/images"

# product name (as in DB) -> list of image filenames
NEW_IMAGES = {
    "10PCS Precision Pick and Hook Set": ["pick-1.jpg", "pick-2.jpg", "pick-3.jpg"],
    "2D Barcode Scanner X11": ["scanner-1.jpg", "scanner-2.jpg", "scanner-3.jpg"],
    "Foldable Tablet Stand": ["stand-1.jpg", "stand-2.jpg", "stand-3.jpg"],
    "Intelligent Pulse Repair Charger": ["charger-1.jpg", "charger-2.jpg", "charger-3.jpg"],
    "Laptop Stand": ["laptop-stand-1.jpg", "laptop-stand-2.jpg", "laptop-stand-3.jpg"],
    "Non-Contact Voltage Tester Pen B15": ["volt-1.jpg", "volt-2.jpg", "volt-3.jpg"],
    "Portable Mini Thermal Printer": ["printer-1.jpg", "printer-2.jpg", "printer-3.jpg"],
    "Screen Storage Rack": ["rack-1.jpg", "rack-2.jpg", "rack-3.jpg"],
    "USB 3.0 Gigabit Ethernet Adapter": ["ethernet-1.png", "ethernet-2.jpg", "ethernet-3.jpg"],
    "USB-C Hub 8-in-1": ["usb-hub-1.jpg", "usb-hub-2.jpg", "usb-hub-3.jpg"],
    "Vertical Ergonomic Mouse": ["mouse-1.jpg", "mouse-2.jpg", "mouse-3.jpg"],
    "WiFi Range Extender": ["wifi-ext-1.jpg", "wifi-ext-2.jpg", "wifi-ext-3.jpg"],
    # Octave III Backpack already fixed previously -> keep octave-1..4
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

def main():
    products = api_get("/products?limit=300")["products"]

    updated = 0
    for name, files in NEW_IMAGES.items():
        p = next((x for x in products if x["name"] == name), None)
        if not p:
            print(f"NOT FOUND in API: {name}")
            continue
        imgs = [{"url": f"{SITE}/{f}", "alt": p["name"], "sortOrder": i, "isPrimary": i == 0}
                for i, f in enumerate(files)]
        payload = {
            "name": p["name"], "model": p["model"], "price": p["price"],
            "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
            "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
            "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
            "images": imgs,
        }
        api_put(f"/products/{p['id']}", payload)
        updated += 1
        print(f"API updated: {name} -> {len(files)} images")

    print(f"\nUpdated {updated} products via API")

    # Mirror the same URLs into local SQLite (fallback data source)
    conn = sqlite3.connect("/home/z/my-project/db/custom.db")
    cur = conn.cursor()
    for name, files in NEW_IMAGES.items():
        rows = cur.execute(
            "SELECT pi.id, pi.sortOrder FROM product_images pi JOIN products p ON pi.productId=p.id WHERE p.name=? ORDER BY pi.sortOrder",
            (name,)).fetchall()
        for i, (img_id, _) in enumerate(rows):
            if i < len(files):
                cur.execute("UPDATE product_images SET url=?, isPrimary=? WHERE id=?",
                            (f"{SITE}/{files[i]}", 1 if i == 0 else 0, img_id))
        # delete extra image rows beyond the new list
        cur.execute(
            "DELETE FROM product_images WHERE productId=(SELECT id FROM products WHERE name=?) AND sortOrder >= ?",
            (name, len(files)))
    conn.commit()

    # verify no non-working image URLs remain in SQLite
    bad = cur.execute("SELECT count(*) FROM product_images WHERE url NOT LIKE '%pixelwiresolutionsapp.github.io%'").fetchone()[0]
    total = cur.execute("SELECT count(*) FROM product_images").fetchone()[0]
    print(f"SQLite: {total} image rows, {bad} external (non-self-hosted) rows remain")
    conn.close()

if __name__ == "__main__":
    main()
