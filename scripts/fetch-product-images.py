#!/usr/bin/env python3
"""
Fetch product images from the web (image search) for all products whose
images are not visible, download them locally to docs/download/images/,
so they can be self-hosted on GitHub Pages.
"""
import json
import os
import subprocess
import urllib.request
import ssl
import re

BASE = "/home/z/my-project"
OUT_DIR = os.path.join(BASE, "docs", "download", "images")
os.makedirs(OUT_DIR, exist_ok=True)

# Products to fix: slug -> search query
PRODUCTS = {
    "pick": "precision pick and hook set car trim removal tool",
    "scanner": "2D wireless barcode scanner handheld black product photo",
    "cam": "EZVIZ C8c Lite 4MP outdoor WiFi security camera white",
    "stand": "foldable tablet phone stand adjustable aluminum desk",
    "charger": "smart car battery pulse repair charger 12V",
    "laptop-stand": "folding laptop stand adjustable ergonomic aluminum riser",
    "volt": "ANENG non-contact voltage tester pen AC detector",
    "octave": "Klip Xtreme Octave III laptop backpack black",
    "printer": "portable mini thermal printer bluetooth receipt label",
    "rack": "LCD monitor screen storage rack shelf organizer",
    "ethernet": "USB 3.0 gigabit ethernet adapter RJ45",
    "usb-hub": "USB-C hub 8-in-1 multiport adapter HDMI",
    "mouse": "vertical ergonomic wireless mouse upright",
    "wifi-ext": "WiFi range extender repeater wall plug",
}

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"

def run_search(query):
    """Run z-ai image-search and return parsed JSON results."""
    try:
        out = subprocess.run(
            ["z-ai", "image-search", "-q", query, "--count", "4", "--gl", "us", "--no-rank"],
            capture_output=True, text=True, timeout=200,
        )
        text = out.stdout
        start = text.find("{")
        if start < 0:
            return []
        # find matching closing brace of the JSON object
        data = json.loads(text[start:])
        return data.get("results", []) if data.get("success") else []
    except Exception as e:
        print(f"    search error: {str(e)[:60]}")
        return []

def download(url, dest):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
            raw = r.read()
        # validate magic bytes
        if not (raw.startswith(b"\xff\xd8") or raw.startswith(b"\x89PNG") or raw[:4] in (b"RIFF",) or raw[:3] == b"GIF"):
            return False
        if len(raw) < 5000:
            return False
        with open(dest, "wb") as f:
            f.write(raw)
        return True
    except Exception:
        return False

def main():
    summary = {}
    for slug, query in PRODUCTS.items():
        print(f"\n=== {slug}: {query}")
        dests = []
        # skip if already downloaded good images
        existing = [f for f in os.listdir(OUT_DIR) if f.startswith(slug + "-") and os.path.getsize(os.path.join(OUT_DIR, f)) > 5000]
        if existing and slug in ("octave", "cam"):
            print(f"    already have {len(existing)} images, keeping")
            summary[slug] = len(existing)
            continue
        results = run_search(query)
        n = 0
        for r in results[:4]:
            url = r.get("original_url", "")
            if not url:
                continue
            n += 1
            ext = ".png" if url.lower().endswith(".png") else ".jpg"
            dest = os.path.join(OUT_DIR, f"{slug}-{n}{ext}")
            if download(url, dest):
                print(f"    saved {slug}-{n}{ext} ({os.path.getsize(dest)//1024}KB) from {url[:60]}")
                dests.append(dest)
            if len(dests) >= 3:
                break
        # clean up failed partial numbering
        summary[slug] = len(dests)
        print(f"    -> {len(dests)} images saved")

    print("\n=== SUMMARY ===")
    for slug, count in summary.items():
        print(f"{slug}: {count} images")

if __name__ == "__main__":
    main()
