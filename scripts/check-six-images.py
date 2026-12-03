#!/usr/bin/env python3
"""Verify the 6 blank-image products now have working primary image URLs on production."""
import json, sys, urllib.request

API = "https://temporary-snappy-beryl-va7pr0z.vercel.app/api/products"
req = urllib.request.Request(API, headers={"Origin": "https://pixelwiresolutionsapp.github.io"})
data = json.load(urllib.request.urlopen(req, timeout=30))
prods = data if isinstance(data, list) else data.get("products", data.get("data", []))

keywords = ["micro-usb", "serial cable", "jack converter", "cash drawer", "trek", "ribbon"]
checked = 0
for p in prods:
    name = str(p.get("name", ""))
    if not any(k in name.lower() for k in keywords):
        continue
    imgs = p.get("images") or []
    if isinstance(imgs, str):
        imgs = [imgs]
    # normalize: images may be [{url: ...}] or ["..."]
    norm = []
    for im in imgs:
        if isinstance(im, dict):
            im = im.get("url") or im.get("src") or ""
        if im:
            norm.append(str(im))
    primary = p.get("primaryImage") or ""
    if isinstance(primary, dict):
        primary = primary.get("url") or ""
    primary = str(primary)
    # verify every image URL of this product
    urls = [u for u in ([primary] + norm) if u]
    results = []
    for u in urls[:4]:
        if u.startswith("//"):
            u = "https:" + u
        if not u.startswith("http"):
            results.append("relative:" + u[:60])
            continue
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, method="HEAD"), timeout=15)
            results.append(str(r.status))
        except Exception as ex:
            results.append("ERR:" + str(ex)[:40])
    checked += 1
    print(f"{name[:52]:52s} imgs={len(imgs)} [{'; '.join(results)}]")
print(f"\nChecked {checked} products")
