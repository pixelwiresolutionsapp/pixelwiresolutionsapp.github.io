#!/usr/bin/env python3
"""Retry failed downloads: intcomex via weserv proxy; inspect tiny accesspro jpg."""
import urllib.request, ssl, socket, struct, os

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(25)
HDRS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
        'Accept': 'image/*,*/*;q=0.8'}
DEST = '/home/z/my-project/docs/download/images'

def sniff(b):
    if b[:3] == b'\xff\xd8\xff': return 'jpg'
    if b[:4] == b'\x89PNG': return 'png'
    if b[:3] == b'GIF': return 'gif'
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP': return 'webp'
    return None

def dims(b, kind):
    try:
        if kind == 'png': return struct.unpack('>II', b[16:24])
        if kind == 'jpg':
            i = 2
            while i < len(b) - 9:
                if b[i] != 0xFF: return (0,0)
                mk = b[i+1]
                if mk in (0xC0,0xC1,0xC2,0xC3):
                    h,w = struct.unpack('>HH', b[i+5:i+9]); return (w,h)
                if mk in (0xD8,0x01) or 0xD0 <= mk <= 0xD7: i += 2
                else:
                    seg = struct.unpack('>H', b[i+2:i+4])[0]; i += 2+seg
        if kind == 'gif': return struct.unpack('<HH', b[6:10])
    except Exception: pass
    return (0,0)

def fetch(url, headers=None):
    req = urllib.request.Request(url, headers=headers or HDRS)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

# 1) inspect the tiny accesspro jpg -> save raw for viewing
tiny_url = 'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.9aJen_y8rqb5rhbH3w4k_wAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=e4e16a51ae07d1be61d4d92d8ec1c3faef7b3ead628f7b72ef7a791a5d9480c4&ipo=images'
try:
    b = fetch(tiny_url)
    with open('/tmp/accesspro-tiny.jpg', 'wb') as f: f.write(b)
    k = sniff(b)
    print(f'tiny accesspro: {len(b)} bytes kind={k} dims={dims(b,k) if k else "?"}')
except Exception as e:
    print('tiny accesspro fetch err:', e)

# 2) intcomex ERC-38B via weserv image proxy
cands = [
    ('https://images.weserv.nl/?url=store.intcomex.com/images/products/ERC-38B.jpg', 'weserv default'),
    ('https://images.weserv.nl/?url=store.intcomex.com/images/products/ERC-38B.jpg&n=-1', 'weserv n=-1'),
    ('https://wsrv.nl/?url=store.intcomex.com/images/products/ERC-38B.jpg', 'wsrv.nl'),
]
for url, label in cands:
    try:
        b = fetch(url)
        k = sniff(b)
        if k and len(b) > 8000:
            fn = f'epson-erc38-1.{k}'
            with open(os.path.join(DEST, fn), 'wb') as f: f.write(b)
            print(f'OK epson-erc38-1 via {label}: {len(b)} bytes {dims(b,k)}')
            break
        else:
            print(f'{label}: kind={k} len={len(b)} - invalid')
    except Exception as e:
        print(f'{label}: {str(e)[:80]}')
