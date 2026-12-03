#!/usr/bin/env python3
"""Try Xtech S3 image candidates for the serial cable (XTC-369 family) and DB9 generic searches."""
import urllib.request, ssl, socket

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(15)
HDRS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
        'Accept': 'image/*,*/*;q=0.8'}

def sniff(b):
    if b[:3] == b'\xff\xd8\xff': return 'jpg'
    if b[:4] == b'\x89PNG': return 'png'
    if b[:3] == b'GIF': return 'gif'
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP': return 'webp'
    return None

BASE = 'https://xtech-frontend.s3.amazonaws.com/media/img/'
candidates = []
for pnu in ['XTC-369', 'XTC-370', 'XTC-371', 'XTC-367', 'XTC-366']:
    for suffix in ['Banner-color.png', 'banner-top.jpg', 'banner-detalle-3.jpg', 'main.jpg', 'imagen.jpg']:
        candidates.append(pnu + '_' + suffix)

for fn in candidates:
    url = BASE + fn
    try:
        req = urllib.request.Request(url, headers=HDRS)
        with urllib.request.urlopen(req, context=ctx) as r:
            b = r.read()
        k = sniff(b)
        print(f'{fn}: {len(b)} bytes kind={k}' + ('  <-- VALID IMAGE' if k and len(b) > 8000 else ''))
    except urllib.error.HTTPError as e:
        print(f'{fn}: HTTP {e.code}')
    except Exception as e:
        print(f'{fn}: {str(e)[:60]}')
