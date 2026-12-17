/**
 * E2E test: inline customer details on a sale + ship-to + Bluetooth receipt bits.
 * Targets a throwaway server (default http://localhost:3001) with its own DB.
 *
 *   DATABASE_URL=file:/tmp/test-e2e.db TEST_ADMIN_PASSWORD=... \
 *   PORT=3001 BASE=http://localhost:3001 node scripts/test-customer-details.mjs
 */
const BASE = process.env.BASE || 'http://localhost:3001'
let cookie = ''

async function call(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...(opts.headers || {}) },
  })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie && setCookie.includes('inv_session=') && !setCookie.includes('inv_session=;')) {
    cookie = setCookie.split(';')[0]
  }
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, json, text }
}

function assert(cond, label) {
  console.log(`${cond ? 'PASS' : 'FAIL'} — ${label}`)
  if (!cond) process.exitCode = 1
}

// 1. Login
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD
if (!ADMIN_PASSWORD) {
  console.error('Set TEST_ADMIN_PASSWORD first')
  process.exit(1)
}
const login = await call('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ username: process.env.TEST_ADMIN_USER || 'admin', password: ADMIN_PASSWORD }),
})
assert(login.status === 200 && login.json?.user?.role === 'ADMIN', `login as admin (${login.json?.user?.username})`)

// 2. Pick an item and make sure it has stock (fresh imports start at 0)
const items = await call('/api/items')
assert(items.status === 200 && items.json.items.length > 0, `items available (${items.json?.items?.length})`)
let item = items.json.items.find((i) => i.stock >= 3)
if (!item) {
  item = items.json.items[0]
  const setStock = await call(`/api/items/${item.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ mode: 'set', quantity: 10, note: 'e2e customer-details test' }),
  })
  assert(setStock.status === 200 && setStock.json.item.stock === 10, `stock set to 10 for testing (${setStock.json?.item?.stock})`)
  item.stock = setStock.json.item.stock
}
const stockBefore = item.stock

// 2b. A rejected sale (no stock) must NOT create an orphan customer
const rejected = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customer: { name: 'Orphan Trap', phone: '876-000-0000' }, lines: [{ itemId: item.id, qty: 999 }] }),
})
assert(rejected.status === 409, `oversell rejected (${rejected.status})`)
const noOrphan = await call('/api/customers?q=orphan')
assert(noOrphan.json.customers.length === 0, 'no orphan customer left by a rejected sale')

// 3. Sale with INLINE customer details (the new flow)
const details = {
  name: 'Tanisha Brown',
  phone: '876-555-0143',
  address: '12 Hope Road',
  city: 'Kingston 6',
  shipTo: 'Unit 5, Barbican Business Centre, 88 Barbican Rd',
}
const sale1 = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customer: details, lines: [{ itemId: item.id, qty: 2 }] }),
})
assert(sale1.status === 200, `sale with inline customer details recorded (${sale1.json?.sale?.number ?? JSON.stringify(sale1.json)})`)
assert(sale1.json?.customerLinked?.id && sale1.json.customerLinked.reused === false, 'new customer created and linked')
const customerId = sale1.json.customerLinked.id

// customer saved with every detail
const customers1 = await call('/api/customers')
const saved = customers1.json.customers.find((c) => c.id === customerId)
assert(saved?.name === 'Tanisha Brown', `customer name saved (${saved?.name})`)
assert(saved?.phone === '876-555-0143', `customer phone saved (${saved?.phone})`)
assert(saved?.address === '12 Hope Road', `customer address saved (${saved?.address})`)
assert(saved?.city === 'Kingston 6', `customer city saved (${saved?.city})`)
assert(saved?.shipTo === details.shipTo, `customer SHIP TO saved (${saved?.shipTo})`)
assert(saved?.qbStatus === 'PENDING', 'customer queued for QuickBooks (PENDING)')

// stock decremented
const afterSale = await call('/api/items')
const itemAfter = afterSale.json.items.find((i) => i.id === item.id)
assert(itemAfter.stock === stockBefore - 2, `stock decremented ${stockBefore} -> ${itemAfter.stock}`)

// 4. Second sale, same details (case differs) — must REUSE, not duplicate
const sale2 = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify(
    { customer: { ...details, name: 'tanisha brown' }, lines: [{ itemId: item.id, qty: 1 }] }
  ),
})
assert(sale2.status === 200 && sale2.json?.customerLinked?.reused === true, 'second sale reuses the same customer (no duplicate)')
const customers2 = await call('/api/customers?q=tanisha')
assert(customers2.json.customers.filter((c) => c.name.toLowerCase() === 'tanisha brown').length === 1, 'exactly one Tanisha Brown in customers')

// 5. Walk-in sale still works
const walkin = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customerId: null, lines: [{ itemId: item.id, qty: 1 }] }),
})
assert(walkin.status === 200 && walkin.json?.customerLinked === null, 'walk-in sale still works (no customer linked)')

// 6. Sale history carries the customer details for receipts
const sales = await call('/api/sales')
const s1 = sales.json.sales.find((s) => s.number === sale1.json.sale.number)
assert(s1?.customer?.shipTo === details.shipTo, 'sale history returns ship-to for printing')
assert(s1?.customer?.phone === '876-555-0143', 'sale history returns phone for printing')

// 7. Customers page API: create + PATCH ship-to
const c3 = await call('/api/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Marcus Green', phone: '876-922-7788', address: '3 Church St', city: 'Spanish Town' }),
})
assert(c3.status === 200, 'customer created from Customers screen')
const patched = await call(`/api/customers/${c3.json.customer.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ shipTo: 'Lot 23, Angels Grove, St Catherine' }),
})
assert(patched.status === 200 && patched.json.customer.shipTo === 'Lot 23, Angels Grove, St Catherine', 'ship-to saved via customer edit')

// 8. QuickBooks sync: the CustomerAdd request must carry BillAddress + ShipAddress
function soap(method, args) {
  const inner = Object.entries(args)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join('')
  return `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${method} xmlns="http://developer.intuit.com/">${inner}</${method}></soap:Body></soap:Envelope>`
}

// wrong connector credentials -> nvu (settings empty by default)
const noConn = await fetch(BASE + '/api/qbwc', {
  method: 'POST',
  headers: { 'Content-Type': 'text/xml' },
  body: soap('authenticate', { strUserName: 'qb-connector', strPassword: 'nope' }),
})
assert((await noConn.text()).includes('nvu'), 'Web Connector rejects wrong credentials')

// set connector credentials
const setSettings = await call('/api/settings', {
  method: 'POST',
  body: JSON.stringify({ wcUsername: 'qb-connector', wcPassword: 'connector-pass-1', incomeAccount: 'Sales', itemSync: false }),
})
assert(setSettings.status === 200, 'connector credentials saved')

async function qb(method, args) {
  const res = await fetch(BASE + '/api/qbwc', {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml' },
    body: soap(method, args),
  })
  return res.text()
}

const auth = await qb('authenticate', { strUserName: 'qb-connector', strPassword: 'connector-pass-1' })
const ticket = (auth.match(/<string>([0-9a-f-]{36})<\/string>/) || [])[1]
assert(Boolean(ticket), 'Web Connector authenticate returns ticket')

const send = await qb('sendRequestXML', {
  ticket,
  strHCPResponse: '',
  strCompanyFileName: 'PixelWire Ltd.QBW',
  qbXMLCountry: 'US',
  qbXMLMajorVers: '13',
  qbXMLMinorVers: '0',
})
const plain = send.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
assert(plain.includes('CustomerAddRq'), 'first queued task is the pending customer')
assert(plain.includes('<BillAddress><Addr1>12 Hope Road</Addr1>'), 'BillAddress carries the street address')
assert(plain.includes('<City>Kingston 6</City>'), 'BillAddress carries the city')
assert(plain.includes('<ShipAddress><Addr1>Unit 5, Barbican Business Centre, 88 Barbican Rd</Addr1>'), 'ShipAddress carries the ship-to')

// respond OK and drain the customer task
const requestId = (send.match(/requestID=(&quot;|")((?:cq|iq|c|i|s)-[^&"<]+)/) || [])[2]
const resp = `<?xml version="1.0"?><?qbxml version="13.0"?><QBXML><QBXMLMsgsRs><CustomerAddRs requestID="${requestId}" statusCode="0" statusSeverity="info"><ListID>80000001-E2E</ListID></CustomerAddRs></QBXMLMsgsRs></QBXML>`
const esc = resp.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '>')
await qb('receiveResponseXML', { ticket, response: esc })
const customers3 = await call('/api/customers')
const synced = customers3.json.customers.find((c) => c.id === customerId)
assert(synced?.qbStatus === 'SYNCED' && synced?.qbListId === '80000001-E2E', 'customer synced into QuickBooks (ListID linked)')

await qb('closeConnection', { ticket })

console.log('\nDone.')
