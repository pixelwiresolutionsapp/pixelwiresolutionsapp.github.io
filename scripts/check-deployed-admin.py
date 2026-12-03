#!/usr/bin/env python3
"""Check the LIVE deployed admin page: does its JS bundle contain the timeout/fallback code?"""
import re, urllib.request, ssl, json

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
UA = {'User-Agent': 'Mozilla/5.0'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, context=ctx) as r:
        return r.read()

html = get('https://pixelwiresolutionsapp.github.io/admin/').decode('utf-8', 'replace')
print('admin page fetched,', len(html), 'bytes')

# find chunk scripts
chunks = re.findall(r'src="(/admin/_next/static/[^"]+\.js[^"]*|/_next/static/[^"]+\.js[^"]*)"', html)
print('chunks referenced:', len(chunks))
for c in chunks:
    print('  ', c)

markers = {
    'formsubmit.co': 'FormSubmit fallback',
    'web3forms': 'Web3Forms fallback',
    'AbortController': 'hard timeout (fetchWithTimeout)',
    'forgot-password': 'server relay call',
    'formsubmit': 'formsubmit (lowercase)',
}
found = {k: 0 for k in markers}
for c in chunks:
    if not c.startswith('/'):
        continue
    url = 'https://pixelwiresolutionsapp.github.io' + c
    try:
        js = get(url).decode('utf-8', 'replace')
    except Exception as e:
        print('  chunk fetch failed:', e)
        continue
    for k in markers:
        found[k] += js.count(k)

print()
for k, label in markers.items():
    print(f'{label} ("{k}"): {found[k]} hits in deployed chunks')

# Also check API route live
print()
API = 'https://temporary-snappy-beryl-va7pr0z.vercel.app/api'
try:
    b = get(API + '/admin/forgot-password')
    print('GET /api/admin/forgot-password ->', b.decode()[:200])
except Exception as e:
    print('GET forgot-password failed:', e)
