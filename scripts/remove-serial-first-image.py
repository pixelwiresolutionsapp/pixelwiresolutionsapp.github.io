#!/usr/bin/env python3
"""Remove the first image (xtech-serial-db9.jpg) from the serial cable product.
The next image (xtech-serial-cable-2.jpg) becomes the primary."""
import json, urllib.request, ssl, os

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api"
PID = "cmvx9ue4g0001l104217r5zic"  # Xtech - Serial cable - 15 cm Xtech
REMOVE = "xtech-serial-db9.jpg"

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
before = [i["url"].rsplit("/", 1)[1] for i in p["images"]]
print("before:", before)
assert before[0] == REMOVE, f"first image is {before[0]}, expected {REMOVE}"

# remaining images, re-sorted, first one becomes primary
keep = [i for i in p["images"] if not i["url"].endswith(REMOVE)]
imgs = [{
    "url": i["url"],
    "alt": name.strip(),
    "sortOrder": n,
    "isPrimary": n == 0,
} for n, i in enumerate(keep)]

payload = {
    "name": p["name"], "model": p["model"], "price": p["price"],
    "description": p.get("description"), "size": p.get("size"), "color": p.get("color"),
    "categoryId": p["category"]["id"], "brandId": p["brand"]["id"],
    "isActive": p["isActive"], "featured": p["featured"], "sortOrder": p["sortOrder"],
    "images": imgs,
}
api_put(f"/products/{PID}", payload)

# verify readback
p2 = next(x for x in api_get("/products?limit=300")["products"] if x["id"] == PID)
after = [(i["url"].rsplit("/", 1)[1], i["isPrimary"]) for i in p2["images"]]
print("after:", after)

# if nothing else references the removed file, delete the orphaned asset
prods = api_get("/products?limit=300")["products"]
refs = [x["name"] for x in prods for i in x.get("images", []) if i["url"].endswith(REMOVE)]
print("other references to", REMOVE + ":", refs)
if not refs:
    fp = f"/home/z/my-project/docs/download/images/{REMOVE}"
    if os.path.exists(fp):
        os.remove(fp)
        print("deleted orphaned image file:", REMOVE)
