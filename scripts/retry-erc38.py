#!/usr/bin/env python3
"""Last attempts for ERC-38B.jpg: DDG proxy on the intcomex URL, then Wayback Machine."""
import urllib.request, ssl, socket, struct, os

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(30)
HDRS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
        'Accept': 'image/*,*/*;q=0.8'}
DEST = '/home/z/my-project/docs/download/images'

def sniff(b):
    if b[:3] == b'\xff\xd8\xff': return 'jpg'
    if b[:4] == b'\x89PNG': return 'png'
    return None

def fetch(url):
    req = urllib.request.Request(url, headers=HDRS)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

tries = [
    ('DDG proxy', 'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fstore.intcomex.com%2Fimages%2Fproducts%2FERC-38B.jpg&f=1&ipo=images'),
    ('Wayback latest', 'https://web.archive.org/web/2026im_/https://store.intcomex.com/images/products/ERC-38B.jpg'),
    ('Wayback 2024', 'https://web.archive.org/web/2024im_/https://store.intcomex.com/images/products/ERC-38B.jpg'),
]
for label, url in tries:
    try:
        b = fetch(url)
        k = sniff(b)
        print(f'{label}: {len(b)} bytes kind={k} head={b[:20].hex()}')
        if k and len(b) > 8000:
            with open(os.path.join(DEST, 'epson-erc38-1.' + k), 'wb') as f:
                f.write(b)
            print(f'SAVED epson-erc38-1.{k}')
            break
    except Exception as e:
        print(f'{label}: {str(e)[:100]}')
