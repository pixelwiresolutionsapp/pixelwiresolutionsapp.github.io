#!/usr/bin/env python3
"""Test FormSubmit activation status for the recovery inbox (sends one diagnostic email)."""
import urllib.request, ssl, json

ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
url = 'https://formsubmit.co/ajax/pixelwiresolutions@yahoo.com'
body = json.dumps({
    '_subject': 'PixelWire Admin — relay diagnostic (safe to ignore)',
    '_template': 'box',
    '_captcha': 'false',
    'message': 'Diagnostic test from the admin setup. If you received this, the FormSubmit relay is active.',
}).encode()
req = urllib.request.Request(url, data=body, headers={
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0',
    'Content-Type': 'application/json',
    'Accept': 'application/json',
})
try:
    with urllib.request.urlopen(req, timeout=20, context=ctx) as r:
        print('status:', r.getcode())
        print('content-type:', r.headers.get('content-type'))
        print('body:', r.read().decode('utf-8', 'replace')[:500])
except urllib.error.HTTPError as e:
    print('HTTP', e.code)
    print('body:', e.read().decode('utf-8', 'replace')[:500])
except Exception as e:
    print('error:', e)
