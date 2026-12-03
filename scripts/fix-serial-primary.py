#!/usr/bin/env python3
"""Swap the wrong primary image (POS monitor) for the DB9 serial cable image."""
import json, urllib.request, ssl, os

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
GH = "https://pixelwiresolutionsapp.github.io/download/images/"
PID = "cmvx9ue4g0001l104217r5zic"  # Xtech - Serial cable - 15 cm Xtech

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

p = next(x for x in api_get("/products?limit=300")["products"] if x["id"] == PID)
name = p["name"]
imgs = [{
    "url": GH + fn,
    "alt": name.strip(),
    "sortOrder": i,
    "isPrimary": i == 0,
} for i, fn in enumerate([
    "xtech-serial-db9.jpg",        # NEW primary: beige DB9 M/F serial cable
    "xtech-serial-cable-2.jpg",    # user-provided, kept
    "xtech-serial-cable-3.jpg",    # user-provided, kept
])]
payload = {
    "name": p["name"], "model": p["model"], "price": p["price"],
    "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
    "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
    "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
    "images": imgs,
}
api_put(f"/products/{PID}", payload)
print("API updated:", name)

# verify readback + make sure nothing else references the old wrong file
prods = api_get("/products?limit=300")["products"]
p2 = next(x for x in prods if x["id"] == PID)
print("readback:", [i["url"].rsplit('/', 1)[1] for i in p2["images"]])

refs = [x["name"] for x in prods for i in x.get("images", []) if i["url"].endswith("xtech-serial-cable-1.jpg")]
print("other references to xtech-serial-cable-1.jpg:", refs)
if not refs:
    fp = "/home/z/my-project/docs/download/images/xtech-serial-cable-1.jpg"
    os.remove(fp)
    print("deleted orphaned wrong image file: xtech-serial-cable-1.jpg")
