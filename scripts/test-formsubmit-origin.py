#!/usr/bin/env python3
"""FormSubmit test emulating the real browser origin of the admin page."""
import urllib.request, ssl, json

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
url = 'https://formsubmit.co/ajax/pixelwiresolutions@yahoo.com'
body = json.dumps({
    '_subject': 'PixelWire Admin — relay diagnostic (safe to ignore)',
    '_template': 'box',
    '_captcha': 'false',
    'message': 'Diagnostic test from the admin reset page. If you got this, the relay works.',
}).encode()
req = urllib.request.Request(url, data=body, headers={
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Origin': 'https://pixelwiresolutionsapp.github.io',
    'Referer': 'https://pixelwiresolutionsapp.github.io/admin/',
})
try:
    with urllib.request.urlopen(req, timeout=25, context=ctx) as r:
        print('status:', r.getcode())
        print('CORS allow-origin:', r.headers.get('access-control-allow-origin'))
        print('body:', r.read().decode('utf-8', 'replace')[:400])
except urllib.error.HTTPError as e:
    print('HTTP', e.code)
    print('body:', e.read().decode('utf-8', 'replace')[:400])
except Exception as e:
    print('error:', e)

# preflight test (what the browser sends first)
print()
req2 = urllib.request.Request(url, method='OPTIONS', headers={
    'Origin': 'https://pixelwiresolutionsapp.github.io',
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type',
    'User-Agent': 'Mozilla/5.0 Chrome/124.0',
})
try:
    with urllib.request.urlopen(req2, timeout=25, context=ctx) as r:
        print('preflight status:', r.getcode())
        print('allow-origin:', r.headers.get('access-control-allow-origin'))
        print('allow-headers:', r.headers.get('access-control-allow-headers'))
except urllib.error.HTTPError as e:
    print('preflight HTTP', e.code, dict(e.headers).get('access-control-allow-origin'))
except Exception as e:
    print('preflight error:', e)
