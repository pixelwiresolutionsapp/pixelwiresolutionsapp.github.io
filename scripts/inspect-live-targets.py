#!/usr/bin/env python3
"""Inspect what the LIVE deployed index.html embeds for the 6 products + download & analyze current image files."""
import json, re, urllib.request, ssl, socket, struct, io

ctx = ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
socket.setdefaulttimeout(15)
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

# 1) LIVE deployed index.html embedded products
html = get('https://pixelwiresolutionsapp.github.io/?nocache=20261203').decode('utf-8', 'replace')
m = re.search(r'let\s+products\s*=\s*(\[.*?\]);', html, re.DOTALL)
print('Embedded products found:', bool(m))
if m:
    prods = json.loads(m.group(1))
    print('Embedded count:', len(prods))
    TARGETS = ['usb cable - 5 pin micro-usb', 'serial cable - 15 cm', 'jack converter',
               'cash drawer', 'trek 15.6', 'print ribbon']
    for p in prods:
        nm = (p.get('name') or '').lower()
        if any(t in nm for t in TARGETS):
            print('-'*80)
            print('LIVE:', p.get('name'))
            for im in (p.get('images') or []):
                u = im.get('url') if isinstance(im, dict) else im
                print('   ', u)

# 2) Download each current image file and analyze
print()
print('='*80)
print('FILE ANALYSIS (live github.io files):')
files = ['micro-usb-1.jpg','micro-usb-2.jpg','micro-usb-3.jpg',
         'serial-cable-1.png','serial-cable-2.jpg','serial-cable-3.jpg',
         'jack-converter-1.jpg','jack-converter-2.jpg','jack-converter-3.jpg',
         'cash-drawer-1.png','cash-drawer-2.jpg','cash-drawer-3.jpg',
         'trek-monitor-1.jpg','trek-monitor-2.jpg','trek-monitor-3.jpg',
         'epson-ribbon-1.jpg','epson-ribbon-2.jpg','epson-ribbon-3.jpg']
for fn in files:
    try:
        b = get(f'https://pixelwiresolutionsapp.github.io/download/images/{fn}')
        magic = b[:8].hex()
        kind = ('JPEG' if b[:3]==b'\xff\xd8\xff' else 'PNG' if b[:4]==b'\x89PNG' else
                'GIF' if b[:3]==b'GIF' else 'WEBP' if b[8:12]==b'WEBP' else 'OTHER:'+magic)
        # dimensions
        w=h=0
        if kind=='PNG':
            w,h = struct.unpack('>II', b[16:24])
        elif kind=='JPEG':
            i=2
            while i < len(b)-9:
                if b[i]!=0xFF: break
                marker=b[i+1]
                if marker in (0xC0,0xC1,0xC2,0xC3):
                    h,w = struct.unpack('>HH', b[i+5:i+9]); break
                elif marker in (0xD8,0x01) or 0xD0<=marker<=0xD7:
                    i+=2
                else:
                    seglen=struct.unpack('>H', b[i+2:i+4])[0]; i+=2+seglen
        print(f'{fn}: {len(b)} bytes, {kind}, {w}x{h}')
    except Exception as e:
        print(f'{fn}: ERROR {e}')
