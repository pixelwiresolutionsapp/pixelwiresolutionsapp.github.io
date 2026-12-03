#!/usr/bin/env python3
"""
Download the user-provided images for the 6 blank products.
Save to docs/download/images/ with NEW filenames, verify magic bytes.
Builds a contact sheet for visual review.
"""
import urllib.request, ssl, socket, struct, os, sys

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(25)
HDRS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://www.bing.com/',
}

DEST = '/home/z/my-project/docs/download/images'

# (product, output basename, url)
TASKS = [
    ('Xtech - USB cable - 5 pin Micro-USB Type B', 'xtech-micro-usb-1',
     'https://xtech-frontend.s3.amazonaws.com/media/img/XTC-368_Banner-color.png'),
    ('Xtech - USB cable - 5 pin Micro-USB Type B', 'xtech-micro-usb-2',
     'https://xtech-frontend.s3.amazonaws.com/media/img/XTC-368_banner-top.jpg'),
    ('Xtech - USB cable - 5 pin Micro-USB Type B', 'xtech-micro-usb-3',
     'https://xtech-frontend.s3.amazonaws.com/media/img/XTC-368_banner-detalle-3.jpg'),
    ('Xtech - Serial cable - 15 cm', 'xtech-serial-cable-1',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.GH5ox7WlXZ5gMELn5X6TIgAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=2997efb7cf1043cf768e71c24d301f2a63dcedbbe3e100bdcdba12f2bbba6aa6&ipo=images'),
    ('Xtech - Serial cable - 15 cm', 'xtech-serial-cable-2',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.orz-QZcvpcizk7Yzovp50gHaHa%3Fpid%3DApi&f=1&ipt=688b9110195b94d0811dc8602792115c661480c218ba4f1e0b33c5441bf87641&ipo=images'),
    ('Xtech - Serial cable - 15 cm', 'xtech-serial-cable-3',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.7mCfVI2T0r68qMg6O5clbwHaFj%3Fpid%3DApi&f=1&ipt=5f16f35fe5792cc5a5d214f8162375978c7682f0562a118abe9ed0bc2df3243e&ipo=images'),
    ('AccessPRO - Jack Converter Adapter', 'accesspro-jack-1',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.vIPwHUT9F26Fdz4ie_7QPwHaHa%3Fr%3D0%26pid%3DApi&f=1&ipt=34ed1c42177020959defbb89caece65795f6f4214e1f22cc0545913461438a99&ipo=images'),
    ('AccessPRO - Jack Converter Adapter', 'accesspro-jack-2',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.9aJen_y8rqb5rhbH3w4k_wAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=e4e16a51ae07d1be61d4d92d8ec1c3faef7b3ead628f7b72ef7a791a5d9480c4&ipo=images'),
    ('Custom America Cash Drawer', 'custom-cash-drawer-1',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse3.mm.bing.net%2Fth%2Fid%2FOIP.Z0nWwt8nA7KKPS449ybsMwHaHa%3Fr%3D0%26pid%3DApi&f=1&ipt=d141a01773e32d7d46b0577d612e6d2d2ef31c8e7d4c3b01715819dac8bb40ce&ipo=images'),
    ('Custom America Cash Drawer', 'custom-cash-drawer-2',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse2.mm.bing.net%2Fth%2Fid%2FOIP.lo4QPnrWkdjt_q-3SdHtawAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=c937a0dfce9083c0dc3c1aa45b86fd9fcf26bd561a768d314928a38df9e29260&ipo=images'),
    ('Custom - Trek 15.6" Touch Monitor Stand', 'custom-trek-stand-1',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse4.mm.bing.net%2Fth%2Fid%2FOIP.lbbWtDQ7zdvLOq2ZB6ANVwAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=9a704388de08ae8f36285e6b7d6fec842c1d0ae4ff21b1c0cfa3c426f2e1dac7&ipo=images'),
    ('Custom - Trek 15.6" Touch Monitor Stand', 'custom-trek-stand-2',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse4.mm.bing.net%2Fth%2Fid%2FOIP.bsLkQctSZqjKFFTqYQHzUgHaEo%3Fr%3D0%26pid%3DApi&f=1&ipt=bcaebbd8c613f86930b43a720cfe06adf1350dadeaaa85c0b7d720299c39affb&ipo=images'),
    ('Epson - Black - print ribbon', 'epson-erc38-1',
     'https://store.intcomex.com/images/products/ERC-38B.jpg'),
    ('Epson - Black - print ribbon', 'epson-erc38-2',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse2.mm.bing.net%2Fth%2Fid%2FOIP.BsoMQM9QwvUnA-TT7PskzwAAAA%3Fr%3D0%26pid%3DApi&f=1&ipt=785b5e867777b300c6f15cce76cb44762a9799d3d041c8ad1c97f3e3b5d21626&ipo=images'),
    ('Epson - Black - print ribbon', 'epson-erc38-3',
     'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse2.mm.bing.net%2Fth%2Fid%2FOIP.Kc6tSFNv7WiK3mArmcs27QHaF5%3Fr%3D0%26pid%3DApi&f=1&ipt=9201de5c98bf2603b50b45d0e72501a2ec17d690f1016e060961ed13d7d4eeb4&ipo=images'),
]

def sniff(b):
    if b[:3] == b'\xff\xd8\xff': return 'jpg'
    if b[:4] == b'\x89PNG': return 'png'
    if b[:3] == b'GIF': return 'gif'
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP': return 'webp'
    return None

def dims(b, kind):
    try:
        if kind == 'png':
            return struct.unpack('>II', b[16:24])
        if kind == 'jpg':
            i = 2
            while i < len(b) - 9:
                if b[i] != 0xFF: return (0, 0)
                mk = b[i+1]
                if mk in (0xC0, 0xC1, 0xC2, 0xC3):
                    h, w = struct.unpack('>HH', b[i+5:i+9]); return (w, h)
                if mk in (0xD8, 0x01) or 0xD0 <= mk <= 0xD7: i += 2
                else:
                    seg = struct.unpack('>H', b[i+2:i+4])[0]; i += 2 + seg
        if kind == 'gif':
            return struct.unpack('<HH', b[6:10])
        if kind == 'webp':
            # VP8X or VP8/VP8L - try simple parse
            if b[12:16] == b'VP8X':
                w = int.from_bytes(b[24:27], 'little') + 1
                h = int.from_bytes(b[27:30], 'little') + 1
                return (w, h)
    except Exception:
        pass
    return (0, 0)

results = []
for prod, base, url in TASKS:
    ok = False
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers=HDRS)
            with urllib.request.urlopen(req, context=ctx) as r:
                b = r.read()
            kind = sniff(b)
            if kind and len(b) > 8000:
                fn = f'{base}.{kind}'
                path = os.path.join(DEST, fn)
                with open(path, 'wb') as f:
                    f.write(b)
                w, h = dims(b, kind)
                print(f'OK   {fn}: {len(b)} bytes {w}x{h}  <- {prod}')
                results.append((prod, fn, len(b), w, h))
                ok = True
                break
            else:
                print(f'FAIL {base}: kind={kind} len={len(b)} (not a valid image) {url[:80]}')
        except Exception as e:
            if attempt == 1:
                print(f'FAIL {base}: {str(e)[:80]} | {url[:80]}')
    if not ok:
        results.append((prod, None, 0, 0, 0))

# convert webp/gif to png if any (browser-safe, consistent)
try:
    from PIL import Image
    for prod, fn, *_ in [r for r in results if r[1]]:
        if fn and (fn.endswith('.webp') or fn.endswith('.gif')):
            p = os.path.join(DEST, fn)
            im = Image.open(p).convert('RGB')
            newfn = fn.rsplit('.', 1)[0] + '.png'
            im.save(os.path.join(DEST, newfn))
            os.remove(p)
            print(f'CONVERTED {fn} -> {newfn}')
except ImportError:
    print('PIL not available; keeping original formats')

n_ok = sum(1 for r in results if r[1])
print(f'\nDownloaded {n_ok}/{len(TASKS)} images')
