#!/usr/bin/env python3
"""Finalize image files: save tiny accesspro, renumber epson files, build contact sheet."""
import os, shutil, glob
from PIL import Image, ImageDraw

DEST = '/home/z/my-project/docs/download/images'

# 1) save tiny accesspro as image 2
shutil.copy('/tmp/accesspro-tiny.jpg', os.path.join(DEST, 'accesspro-jack-2.jpg'))
print('saved accesspro-jack-2.jpg')

# 2) renumber epson: -2->-1, -3->-2
if os.path.exists(os.path.join(DEST, 'epson-erc38-2.jpg')):
    os.rename(os.path.join(DEST, 'epson-erc38-2.jpg'), os.path.join(DEST, 'epson-erc38-1.jpg'))
if os.path.exists(os.path.join(DEST, 'epson-erc38-3.jpg')):
    os.rename(os.path.join(DEST, 'epson-erc38-3.jpg'), os.path.join(DEST, 'epson-erc38-2.jpg'))
print('renumbered epson-erc38-1.jpg, epson-erc38-2.jpg')

# 3) contact sheet
new_files = [
    'xtech-micro-usb-1.png', 'xtech-micro-usb-2.jpg', 'xtech-micro-usb-3.jpg',
    'xtech-serial-cable-1.jpg', 'xtech-serial-cable-2.jpg', 'xtech-serial-cable-3.jpg',
    'accesspro-jack-1.jpg', 'accesspro-jack-2.jpg',
    'custom-cash-drawer-1.jpg', 'custom-cash-drawer-2.jpg',
    'custom-trek-stand-1.jpg', 'custom-trek-stand-2.jpg',
    'epson-erc38-1.jpg', 'epson-erc38-2.jpg',
]
cols, cell, pad = 5, 260, 28
rows = (len(new_files) + cols - 1) // cols
sheet = Image.new('RGB', (cols*cell, rows*(cell+pad)), 'white')
d = ImageDraw.Draw(sheet)
for i, fn in enumerate(new_files):
    p = os.path.join(DEST, fn)
    im = Image.open(p).convert('RGB')
    im.thumbnail((cell-8, cell-8))
    x = (i % cols) * cell
    y = (i // cols) * (cell+pad)
    sheet.paste(im, (x + (cell-im.width)//2, y + (cell-im.height)//2))
    d.text((x+4, y+cell+2), fn, fill='black')
sheet.save('/tmp/contact-sheet.jpg', quality=82)
print('contact sheet saved: /tmp/contact-sheet.jpg', sheet.size)
