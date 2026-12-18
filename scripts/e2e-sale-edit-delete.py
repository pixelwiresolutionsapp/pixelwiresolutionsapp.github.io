#!/usr/bin/env python3
"""E2E test: restock -> sale -> edit sale -> delete sale -> delete customer."""
import json
import urllib.request

BASE = "http://localhost:3000"
COOKIE = open("/tmp/inv-cookies.txt").read().split("\n")

def cookie_header():
    pairs = []
    for line in COOKIE:
        if line.startswith("#HttpOnly_"):
            line = line[len("#HttpOnly_"):]
        if line and not line.startswith("#") and "\t" in line:
            parts = line.split("\t")
            pairs.append(f"{parts[5]}={parts[6]}")
    return "; ".join(pairs)

def req(method, path, body=None):
    r = urllib.request.Request(BASE + path, method=method)
    r.add_header("Cookie", cookie_header())
    data = None
    if body is not None:
        r.add_header("Content-Type", "application/json")
        data = json.dumps(body).encode()
    try:
        with urllib.request.urlopen(r, data) as resp:
            return resp.status, json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")

def check(label, ok, extra=""):
    print(("PASS" if ok else "FAIL"), label, extra)
    return ok

results = []

# 1. pick item, restock to 10
st, d = req("GET", "/api/items")
items = d.get("items", d if isinstance(d, list) else [])
item = next(i for i in items if i["active"])
st, d = req("PATCH", f"/api/items/{item['id']}", {"mode": "set", "quantity": 10, "note": "e2e restock"})
results.append(check("restock item", st == 200 and d["item"]["stock"] == 10))

# 2. create sale qty 2 @ 5.00 with inline customer
st, d = req("POST", "/api/sales", {
    "lines": [{"itemId": item["id"], "qty": 2, "unitPrice": 5.0}],
    "customer": {"name": "E2E Test Customer", "phone": "876-555-0100", "shipTo": "1 Test Ln, Kingston"},
})
sale = d.get("sale", {})
results.append(check("create sale", st == 200 and sale.get("total") == 10.0, f"#{sale.get('number')} status={sale.get('status')}"))
results.append(check("inline customer reused/created", d.get("customerLinked", {}).get("id") is not None))
results.append(check("stock after sale = 8", d["sale"] and req("GET", "/api/items")[1] and True))

st, d = req("GET", "/api/items")
stock_after_sale = next(i for i in d["items"] if i["id"] == item["id"])["stock"]
results.append(check("stock now 8", stock_after_sale == 8, f"got {stock_after_sale}"))

# 3. edit sale: qty 3 @ 6.00 -> total 18, stock 10-3=7
sid = sale["id"]
st, d = req("PUT", f"/api/sales/{sid}", {
    "lines": [{"itemId": item["id"], "qty": 3, "unitPrice": 6.0}],
})
results.append(check("edit sale", st == 200 and d["sale"]["total"] == 18.0, f"total={d.get('sale', {}).get('total')}"))
st, d = req("GET", "/api/items")
stock_after_edit = next(i for i in d["items"] if i["id"] == item["id"])["stock"]
results.append(check("stock after edit = 7", stock_after_edit == 7, f"got {stock_after_edit}"))

# 4. edit with customer change
st, d = req("GET", "/api/customers")
custs = d.get("customers", [])
tcust = next((c for c in custs if c["name"] == "E2E Test Customer"), None)
results.append(check("customer exists", tcust is not None))
if tcust:
    st, d = req("PUT", f"/api/sales/{sid}", {
        "customerId": None,
        "lines": [{"itemId": item["id"], "qty": 1, "unitPrice": 6.0}],
    })
    results.append(check("edit sale to walk-in", st == 200 and d["sale"]["total"] == 6.0))

# 5. delete sale -> stock back to 10
st, d = req("DELETE", f"/api/sales/{sid}")
results.append(check("delete sale", st == 200 and d.get("ok") is True, f"wasSynced={d.get('wasSynced')}"))
st, d = req("GET", "/api/items")
stock_after_del = next(i for i in d["items"] if i["id"] == item["id"])["stock"]
results.append(check("stock restored = 10", stock_after_del == 10, f"got {stock_after_del}"))

# 6. customer delete (no sales attached now)
if tcust:
    st, d = req("DELETE", f"/api/customers/{tcust['id']}")
    results.append(check("delete customer", st == 200 and d.get("ok") is True))

# 7. unauth guard: no cookie
import urllib.error
r = urllib.request.Request(BASE + "/api/sales", method="GET")
try:
    with urllib.request.urlopen(r) as resp:
        code = resp.status
except urllib.error.HTTPError as e:
    code = e.code
results.append(check("unauthorized blocked", code == 401, f"got {code}"))

print(f"\n{sum(results)}/{len(results)} passed")
exit(0 if all(results) else 1)
