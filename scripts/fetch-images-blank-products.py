#!/usr/bin/env python3
"""
Fetch product images (via image search) for all products that currently have
NO images at all, and save them locally to docs/download/images/ so they are
self-hosted on GitHub Pages.
"""
import json, os, subprocess, urllib.request, ssl

BASE = "/home/z/my-project"
OUT_DIR = os.path.join(BASE, "docs", "download", "images")
os.makedirs(OUT_DIR, exist_ok=True)

# slug -> search query  (for the 9 products that currently have zero images)
PRODUCTS = {
    "trek-monitor": "Trek 15.6 inch portable touchscreen monitor display",
    "hdmi-switch": "8K HDMI 2 port bidirectional switch aluminum alloy",
    "serial-cable": "DB9 RS232 serial cable 15cm male to male",
    "jack-converter": "3.5mm female jack converter adapter plug",
    "micro-usb": "Micro-USB Type B cable 5 pin charge data cable",
    "zebra-scanner": "Zebra DS2278 wireless barcode scanner",
    "cash-drawer": "POS cash drawer 5 bill 8 coin compartments RJ12 black",
    "epson-ribbon": "Epson POS receipt printer ribbon cartridge black",
    "elo-monitor": "Elo 1509L 15.6 inch LCD touchscreen monitor",
}

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"

def run_search(query):
    try:
        out = subprocess.run(
            ["z-ai", "image-search", "-q", query, "--count", "6", "--gl", "us", "--no-rank"],
            capture_output=True, text=True, timeout=200,
        )
        text = out.stdout
        start = text.find("{")
        if start < 0:
            return []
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
        if not (raw.startswith(b"\xff\xd8") or raw.startswith(b"\x89PNG") or raw[:4] == b"RIFF" or raw[:3] == b"GIF"):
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
        results = run_search(query)
        saved = 0
        for r in results:
            if saved >= 3:
                break
            url = r.get("original_url", "")
            if not url:
                continue
            ext = ".png" if url.lower().endswith(".png") else ".jpg"
            dest = os.path.join(OUT_DIR, f"{slug}-{saved + 1}{ext}")
            if download(url, dest):
                print(f"    saved {slug}-{saved + 1}{ext} ({os.path.getsize(dest)//1024}KB) from {url[:70]}")
                saved += 1
        summary[slug] = saved
        print(f"    -> {saved} images saved")

    print("\n=== SUMMARY ===")
    for slug, count in summary.items():
        print(f"{slug}: {count} images")

if __name__ == "__main__":
    main()
