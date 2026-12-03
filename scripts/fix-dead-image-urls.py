#!/usr/bin/env python3
"""Fix dead image URLs in the Neon DB via the live API:
- Octave III Backpack: replace 4 dead z-cdn.chatglm.cn URLs with self-hosted octave-*.jpg
"""
import json
import urllib.request
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
SITE = "https://pixelwiresolutionsapp.github.io"

def api_get(path):
    req = urllib.request.Request(f"{API}{path}", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.loads(r.read())

def api_put(path, data):
    req = urllib.request.Request(
        f"{API}{path}",
        data=json.dumps(data).encode(),
        headers={"User-Agent": UA, "Content-Type": "application/json"},
        method="PUT",
    )
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return json.loads(r.read())

def main():
    products = api_get("/products?limit=300")["products"]

    # 1. Fix Octave III Backpack images
    octave = next((p for p in products if "Octave" in p["name"]), None)
    if not octave:
        print("ERROR: Octave III Backpack not found in API")
        return
    dead_zcdn = [i for i in octave["images"] if "chatglm" in i["url"]]
    print(f"Octave III Backpack: {len(octave['images'])} images, {len(dead_zcdn)} dead z-cdn URLs")

    if dead_zcdn:
        new_images = [
            {"url": f"{SITE}/download/images/octave-{n}.jpg", "alt": "Octave III Backpack", "sortOrder": i, "isPrimary": i == 0}
            for i, n in enumerate([1, 2, 3, 4])
        ]
        payload = {
            "name": octave["name"],
            "model": octave["model"],
            "price": octave["price"],
            "description": octave.get("description"),
            "size": octave.get("size"),
            "color": octave.get("color"),
            "categoryId": octave["category"]["id"],
            "brandId": octave["brand"]["id"],
            "isActive": octave["isActive"],
            "featured": octave["featured"],
            "sortOrder": octave["sortOrder"],
            "images": new_images,
        }
        result = api_put(f"/products/{octave['id']}", payload)
        print(f"Updated Octave III Backpack via API: {len(result.get('images', new_images))} images now")
        for img in result.get("images", []):
            print(f"   {img['url']}")

    # 2. scanner-7.jpg needs no DB change (file will be committed)

    # 3. Verify no other dead z-cdn URLs remain anywhere
    products2 = api_get("/products?limit=300")["products"]
    remaining = [i["url"] for p in products2 for i in p.get("images", []) if "chatglm" in i["url"]]
    print(f"\nRemaining z-cdn URLs in API: {len(remaining)}")
    for u in remaining:
        print(f"   {u}")

if __name__ == "__main__":
    main()
