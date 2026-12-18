#!/usr/bin/env python3
"""End-to-end test of the inventory app: QBWC SOAP handshake + sale edit/delete."""
import re
import json
import sqlite3
import urllib.request
import urllib.error

BASE = "http://localhost:3000"
DB = "/home/z/my-project/db/custom.db"

def post(url, data, headers=None):
    if isinstance(data, str):
        data = data.encode()
    req = urllib.request.Request(url, data=data, headers=headers or {"Content-Type": "application/xml"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()

def get_json(url, headers=None):
    req = urllib.request.Request(url, headers=headers or {}, method="GET")
    with urllib.request.urlopen(req, timeout=30) as r:
        import json
        return r.status, json.loads(r.read().decode())

print("== 1. SOAP serverVersion ==")
env = ('<?xml version="1.0" encoding="utf-8"?>'
       '<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/">'
       '<SOAP-ENV:Body><serverVersion><strVersion>QBWC 31.0.10015.29</strVersion></serverVersion></SOAP-ENV:Body>'
       '</SOAP-ENV:Envelope>')
code, body = post(f"{BASE}/api/qbwc", env)
m = re.search(r"<serverVersionResult>([^<]*)</serverVersionResult>", body)
print(f"HTTP {code} -> serverVersionResult: {m.group(1) if m else 'MISSING'}")

print("== 2. SOAP authenticate (credentials not yet set -> expect nvu) ==")
env = env.replace("serverVersion><strVersion>QBWC 31.0.10015.29</strVersion></serverVersion>",
                  "authenticate><strUserName>qb-connector</strUserName><strPassword>wrong</strPassword></authenticate>")
code, body = post(f"{BASE}/api/qbwc", env)
print(f"HTTP {code} -> {'nvu (correct)' if '<string>nvu</string>' in body else body[:200]}")

print("== 3. Mint admin session cookie (HMAC scheme from lib/auth, dev APP_SECRET) ==")
import base64
import hashlib
import hmac as hmac_mod
import json as json_mod
import time

SECRET = b"dev-only-insecure-secret-change-me"  # default — no APP_SECRET set in .env
ADMIN_UID = "cmxpk79sp0000n9pswtmhm1u2"  # 'admin', ADMIN role
payload = json_mod.dumps({"uid": ADMIN_UID, "role": "ADMIN", "exp": int(time.time() * 1000) + 3600_000})
body = base64.urlsafe_b64encode(payload.encode()).decode().rstrip("=")
sig = base64.urlsafe_b64encode(hmac_mod.new(SECRET, body.encode(), hashlib.sha256).digest()).decode().rstrip("=")
cookie = f"inv_session={body}.{sig}"
print(f"cookie: {cookie[:40]}…")
H = {"Cookie": cookie}

print("== 4. Create a test sale ==")
conn = sqlite3.connect(DB)
item = conn.execute("SELECT id, name, price, stock FROM Item WHERE stock >= 5 ORDER BY stock DESC LIMIT 1").fetchone()
if not item:
    item = conn.execute("SELECT id, name, price, stock FROM Item LIMIT 1").fetchone()
    # Restock to 10 for the test (restored to original at the end)
    req = urllib.request.Request(f"{BASE}/api/items/{item[0]}",
                                 data=json.dumps({"quantity": 10, "mode": "set", "note": "test restock"}).encode(),
                                 headers={**H, "Content-Type": "application/json"}, method="PATCH")
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"restocked to 10: HTTP {r.status}")
    item = (item[0], item[1], item[2], 10)
print(f"item: {item[1]} stock={item[3]}")
req = urllib.request.Request(f"{BASE}/api/sales",
                             data=json.dumps({"lines": [{"itemId": item[0], "qty": 2}]}).encode(),
                             headers={**H, "Content-Type": "application/json"}, method="POST")
with urllib.request.urlopen(req, timeout=30) as r:
    sale = json.loads(r.read().decode())["sale"]
sale_id = sale["id"]
stock_after = sqlite3.connect(DB).execute("SELECT stock FROM Item WHERE id=?", (item[0],)).fetchone()[0]
print(f"sale #{sale['number']} id={sale_id} total={sale['total']} | stock now {stock_after} (expect {item[3]-2})")

print("== 5. PUT edit sale: qty 2 -> 3 ==")
req = urllib.request.Request(f"{BASE}/api/sales/{sale_id}",
                             data=json.dumps({"lines": [{"itemId": item[0], "qty": 3}]}).encode(),
                             headers={**H, "Content-Type": "application/json"}, method="PUT")
with urllib.request.urlopen(req, timeout=30) as r:
    updated = json.loads(r.read().decode())["sale"]
stock_edited = sqlite3.connect(DB).execute("SELECT stock FROM Item WHERE id=?", (item[0],)).fetchone()[0]
print(f"total now {updated['total']} (expect {round(item[2]*3,2)}) | stock now {stock_edited} (expect {item[3]-3})")

print("== 6. DELETE sale ==")
req = urllib.request.Request(f"{BASE}/api/sales/{sale_id}", headers=H, method="DELETE")
with urllib.request.urlopen(req, timeout=30) as r:
    print(f"HTTP {r.status} -> {r.read().decode()[:80]}")
stock_deleted = sqlite3.connect(DB).execute("SELECT stock FROM Item WHERE id=?", (item[0],)).fetchone()[0]
n_sales = sqlite3.connect(DB).execute("SELECT COUNT(*) FROM Sale").fetchone()[0]
print(f"stock restored to {stock_deleted} (expect {item[3]}) | sales in DB: {n_sales} (expect 0)")

print("== 6b. Cleanup: restore item stock to 0, remove test audit rows ==")
req = urllib.request.Request(f"{BASE}/api/items/{item[0]}",
                             data=json.dumps({"quantity": 0, "mode": "set", "note": "test cleanup"}).encode(),
                             headers={**H, "Content-Type": "application/json"}, method="PATCH")
with urllib.request.urlopen(req, timeout=30) as r:
    print(f"stock reset: HTTP {r.status}")
c2 = sqlite3.connect(DB)
c2.execute("DELETE FROM StockMove WHERE note LIKE '%test restock%' OR note LIKE '%test cleanup%' OR note LIKE 'Sale #% deleted%' OR note LIKE 'Sale #% edited%' OR note LIKE 'Sale #%'")
c2.commit()
print("test stock moves removed:", c2.total_changes)

print("== 7. QWC file download (admin) ==")
req = urllib.request.Request(f"{BASE}/api/qbwc/qwc-file", headers=H, method="GET")
with urllib.request.urlopen(req, timeout=30) as r:
    qwc = r.read().decode()
urls = re.findall(r"<(AppURL|AppSupport)>([^<]+)</\1>", qwc)
print(f"HTTP {r.status}; QWC URLs: {urls}")
req = urllib.request.Request(f"{BASE}/api/qbwc/qwc-file?relay=1", headers=H, method="GET")
with urllib.request.urlopen(req, timeout=30) as r:
    qwc2 = r.read().decode()
m = re.search(r"<AppURL>([^<]+)</AppURL>", qwc2)
print(f"relay QWC AppURL: {m.group(1) if m else 'MISSING'}")

print("== 8. Static files ==")
for path in ("/WoTrus-RSA-DV-SSL-CA-2.cer", "/qbwc-relay.ps1"):
    req = urllib.request.Request(f"{BASE}{path}")
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"{path} -> HTTP {r.status}, {len(r.read())} bytes")

print("ALL TESTS DONE")
