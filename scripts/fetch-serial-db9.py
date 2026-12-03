#!/usr/bin/env python3
"""Download the chosen DB9 serial cable image, verify, save, and build a preview sheet with existing images."""
import urllib.request, ssl, socket, struct, os
from PIL import Image, ImageDraw

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
socket.setdefaulttimeout(25)
HDRS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
        'Accept': 'image/*,*/*;q=0.8'}
DEST = '/home/z/my-project/docs/download/images'
URL = 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/4604aacc9ee3.jpg'  # beige DB9 M/F serial cable 2266x2560

req = urllib.request.Request(URL, headers=HDRS)
with urllib.request.urlopen(req, context=ctx) as r:
    b = r.read()
assert b[:3] == b'\xff\xd8\xff' or b[:4] == b'\x89PNG', f'not an image: {b[:8].hex()}'
ext = 'jpg' if b[:3] == b'\xff\xd8\xff' else 'png'
fn = f'xtech-serial-db9.{ext}'
with open(os.path.join(DEST, fn), 'wb') as f:
    f.write(b)
print(f'saved {fn}: {len(b)} bytes')

# preview: new image + the two existing images (cable-2, cable-3)
names = [fn, 'xtech-serial-cable-2.jpg', 'xtech-serial-cable-3.jpg']
cols, cell, pad = 3, 320, 30
sheet = Image.new('RGB', (cols*cell, cell+pad), 'white')
d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    im = Image.open(os.path.join(DEST, n)).convert('RGB')
    im.thumbnail((cell-8, cell-8))
    x = i*cell
    sheet.paste(im, (x + (cell-im.width)//2, (cell-im.height)//2))
    d.text((x+6, cell+4), n, fill='black')
sheet.save('/tmp/serial-preview.jpg', quality=82)
print('preview saved /tmp/serial-preview.jpg')
