/**
 * End-to-end test for the inventory app (dev server on :3000).
 * Simulates: login → stock set → customer create → sale → stock decrement
 * → QuickBooks Web Connector SOAP sessions (authenticate, request, response)
 * including the query-before-add flow used with EXISTING company files:
 *   round 1: every name is missing in the file → query then create
 *   round 2: a customer already in the file → matched by name, NO duplicate
 */
const BASE = 'http://localhost:3000'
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

// 1. Login — credentials come from the environment, never from this file
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD
if (!ADMIN_PASSWORD) {
  console.error('Set TEST_ADMIN_PASSWORD=<the admin password> before running this test')
  process.exit(1)
}
const bad = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'wrong' }) })
assert(bad.status === 401, 'wrong password rejected (401)')
const login = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: ADMIN_PASSWORD }) })
assert(login.status === 200 && login.json?.user?.role === 'ADMIN', `login as admin (${login.json?.user?.username})`)

// 2. Items
const items = await call('/api/items')
assert(items.status === 200 && items.json.items.length === 46, `46 store items imported (${items.json?.items?.length})`)
const target = items.json.items[0]
await call(`/api/items/${target.id}`, { method: 'PATCH', body: JSON.stringify({ mode: 'set', quantity: 10, note: 'e2e count' }) })
const afterSet = await call('/api/items')
const t2 = afterSet.json.items.find((i) => i.id === target.id)
assert(t2.stock === 10, `stock set to 10 (${t2.name.slice(0, 30)} → ${t2.stock})`)

// 3. Customer
const cust = await call('/api/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Test Customer', phone: '876-555-0100', city: 'Kingston' }),
})
assert(cust.status === 200 && cust.json.customer.qbStatus === 'PENDING', 'customer created, queued for QB')

// 4. Sale (2 units) — stock 10 → 8
const sale = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customerId: cust.json.customer.id, lines: [{ itemId: target.id, qty: 2 }] }),
})
assert(sale.status === 200 && sale.json.sale.number === 1, `sale #1 recorded (total $${sale.json?.sale?.total?.toFixed?.(2)})`)
const afterSale = await call('/api/items')
assert(afterSale.json.items.find((i) => i.id === target.id).stock === 8, 'stock auto-decremented 10 → 8')

// 4b. Sale with INLINE customer details — details typed straight into the sale
// must create-or-reuse a customer and carry the ship-to address.
const inlineSale = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({
    customer: { name: 'Inline Buyer', phone: '876-555-0177', address: '7 King St', city: 'Kingston', shipTo: 'Dock 2, Newport West' },
    lines: [{ itemId: target.id, qty: 1 }],
  }),
})
assert(inlineSale.status === 200 && inlineSale.json.customerLinked?.id, 'inline-customer sale recorded and linked')
const inlineCust = (await call('/api/customers')).json.customers.find((c) => c.id === inlineSale.json.customerLinked.id)
assert(inlineCust?.shipTo === 'Dock 2, Newport West', `inline customer ship-to saved (${inlineCust?.shipTo})`)
assert(inlineCust?.phone === '876-555-0177', 'inline customer phone saved')
const inlineRepeat = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customer: { name: 'inline buyer' }, lines: [{ itemId: target.id, qty: 1 }] }),
})
assert(inlineRepeat.json.customerLinked?.reused === true, 'same-name inline customer reused, not duplicated')

// oversell blocked
const oversell = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customerId: null, lines: [{ itemId: target.id, qty: 999 }] }),
})
assert(oversell.status === 409, `oversell blocked (${(oversell.json?.error || '').slice(0, 40)}...)`)

// 4c. EDIT a sale — quantities/prices change and stock follows automatically
const secondItem = items.json.items[1]
await call(`/api/items/${secondItem.id}`, { method: 'PATCH', body: JSON.stringify({ mode: 'set', quantity: 6, note: 'e2e count' }) })
const editSale = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customerId: cust.json.customer.id, lines: [{ itemId: target.id, qty: 2 }] }),
})
assert(editSale.status === 200, `editable sale #${editSale.json?.sale?.number} created`)
const edited = await call(`/api/sales/${editSale.json.sale.id}`, {
  method: 'PATCH',
  body: JSON.stringify({
    lines: [
      { itemId: target.id, qty: 1, unitPrice: 99.5 }, // 2 → 1: one unit back on the shelf
      { itemId: secondItem.id, qty: 3 }, // new line: 3 off the shelf
    ],
  }),
})
assert(edited.status === 200 && edited.json.sale.lines.length === 2, `sale edited — now ${edited.json?.sale?.lines?.length} lines`)
assert(edited.json.sale.total === 99.5 * 1 + secondItem.price * 3, `total recalculated ($${edited.json?.sale?.total?.toFixed?.(2)})`)
const afterEdit = await call('/api/items')
const tStock = afterEdit.json.items.find((i) => i.id === target.id).stock
const s2Stock = afterEdit.json.items.find((i) => i.id === secondItem.id).stock
// target was at 6 before the edit-sale (10 - 2 - 1 - 1), edit-sale took 2 more,
// the edit gave 1 back: 6 - 2 + 1 = 5
assert(tStock === 5, `edited qty returned stock (target → ${tStock})`)
assert(s2Stock === 6 - 3, `new line took stock (item 2 → ${s2Stock})`)

// 4d. DELETE a sale — everything goes back on the shelf, sale leaves history
const delSale = await call(`/api/sales/${editSale.json.sale.id}`, { method: 'DELETE' })
assert(delSale.status === 200 && delSale.json.ok, `sale #${editSale.json?.sale?.number} deleted`)
const afterDelete = await call('/api/items')
assert(afterDelete.json.items.find((i) => i.id === target.id).stock === 6, `delete restored stock (target → ${afterDelete.json.items.find((i) => i.id === target.id).stock})`)
assert(afterDelete.json.items.find((i) => i.id === secondItem.id).stock === 6, `delete restored new-line stock (item 2 → ${afterDelete.json.items.find((i) => i.id === secondItem.id).stock})`)
const goneCheck = await call('/api/sales')
assert(!goneCheck.json.sales.some((x) => x.id === editSale.json.sale.id), 'deleted sale gone from history')

// 5. Web Connector SOAP session
function soap(method, args) {
  const inner = Object.entries(args)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join('')
  return `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${method} xmlns="http://developer.intuit.com/">${inner}</${method}></soap:Body></soap:Envelope>`
}

// wrong connector credentials → nvu
const noConn = await fetch(BASE + '/api/qbwc', {
  method: 'POST',
  headers: { 'Content-Type': 'text/xml' },
  body: soap('authenticate', { strUserName: 'qb-connector', strPassword: 'nope' }),
})
const noConnText = await noConn.text()
assert(noConnText.includes('nvu'), 'Web Connector rejects wrong credentials')

// set connector credentials (admin session)
const setSettings = await call('/api/settings', {
  method: 'POST',
  body: JSON.stringify({ wcUsername: 'qb-connector', wcPassword: 'connector-pass-1', incomeAccount: 'Sales', itemSync: true }),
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
const ticketMatch = auth.match(/<string>([0-9a-f-]{36})<\/string>/)
assert(Boolean(ticketMatch), 'Web Connector authenticate returns ticket')
const ticket = ticketMatch[1]

async function sendNext(companyFile, t) {
  const send = await qb('sendRequestXML', { ticket: t, strHCPResponse: '', strCompanyFileName: companyFile || 'PixelWire Ltd.QBW', qbXMLCountry: 'US', qbXMLMajorVers: '13', qbXMLMinorVers: '0' })
  const m = send.match(/requestID=(&quot;|")((?:cq|iq|c|i|s)-[^&"<]+)/)
  return { send, requestId: m ? m[2] : null }
}

// Escape helper: the real Web Connector sends the qbXML response as an
// XML-escaped string inside the <response> element.
const escXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * Drain the queue like the real Web Connector. options:
 *   customerExists: (name) => boolean  — is this name already in the QB file?
 *   itemExists:     (name) => boolean
 * Counters record which request types were seen.
 */
async function drain(counters, opts = {}) {
  let drained = false
  let cycles = 0
  while (cycles++ < 400) {
    const { send, requestId } = await sendNext(opts.companyFile, opts.ticket)
    const isQuery = send.includes('QueryRq')
    const isAdd = send.includes('AddRq')
    if (!requestId || (!isQuery && !isAdd)) {
      drained = true
      break
    }
    let resp
    // The qbXML arrives XML-escaped inside the SOAP envelope — unescape
    // before reading the FullName we are being asked about.
    const plain = send.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    if (send.includes('CustomerQueryRq')) {
      counters.customerQueries++
      const name = (plain.match(/<FullName>([^<]+)<\/FullName>/) || [])[1] || ''
      counters.customerOrder ||= []
      counters.customerOrder.push(opts.customerExists?.(name) ? 'query-found' : 'query-miss')
      counters.firstCustomerRequest ||= 'query'
      resp = opts.customerExists?.(name)
        ? `<CustomerQueryRs requestID="${requestId}" statusCode="0" statusSeverity="info"><CustomerRet><ListID>80000099-EXISTING</ListID><Name>${name}</Name></CustomerRet></CustomerQueryRs>`
        : `<CustomerQueryRs requestID="${requestId}" statusCode="1" statusSeverity="warn" statusMessage="A query request did not find a matching object: CustomerRet"></CustomerQueryRs>`
    } else if (send.includes('ItemNonInventoryQueryRq')) {
      counters.itemQueries++
      const name = (plain.match(/<FullName>([^<]+)<\/FullName>/) || [])[1] || ''
      counters.firstItemRequest ||= 'query'
      resp = opts.itemExists?.(name)
        ? `<ItemNonInventoryQueryRs requestID="${requestId}" statusCode="0"><ItemNonInventoryRet><ListID>80000888-EXISTING</ListID><Name>${name}</Name></ItemNonInventoryRet></ItemNonInventoryQueryRs>`
        : `<ItemNonInventoryQueryRs requestID="${requestId}" statusCode="1" statusSeverity="warn" statusMessage="A query request did not find a matching object: ItemNonInventoryRet"></ItemNonInventoryQueryRs>`
    } else if (send.includes('CustomerAddRq')) {
      counters.customerAdds++
      counters.customerOrder ||= []
      counters.customerOrder.push('add')
      counters.firstCustomerRequest ||= 'add'
      resp = `<CustomerAddRs requestID="${requestId}" statusCode="0" statusSeverity="info"><ListID>80000001-TEST</ListID></CustomerAddRs>`
    } else if (send.includes('ItemNonInventoryAddRq')) {
      counters.itemAdds++
      counters.firstItemRequest ||= 'add'
      resp = `<ItemNonInventoryAddRs requestID="${requestId}" statusCode="0"><ListID>80000002-TEST</ListID></ItemNonInventoryAddRs>`
    } else if (send.includes('InvoiceAddRq')) {
      counters.invoices++
      resp = `<InvoiceAddRs requestID="${requestId}" statusCode="0"><TxnID>90001-TEST</TxnID></InvoiceAddRs>`
    } else {
      console.log('  unknown request in cycle', cycles, send.slice(0, 300))
      break
    }
    const full = `<?xml version="1.0"?><?qbxml version="13.0"?><QBXML><QBXMLMsgsRs>${resp}</QBXMLMsgsRs></QBXML>`
    await qb('receiveResponseXML', { ticket: opts.ticket, response: escXml(full) })
  }
  return { drained, cycles }
}

function showCounters(label, c) {
  console.log(`  [${label}] queries(c/i): ${c.customerQueries}/${c.itemQueries}  adds(c/i): ${c.customerAdds}/${c.itemAdds}  invoices: ${c.invoices}  first-c: ${c.firstCustomerRequest}  first-i: ${c.firstItemRequest}`)
}

// ─── Round 1: EMPTY match state — nothing exists in the company file yet.
// Every customer/item must be queried first, then created (no blind adds).
const r1 = { customerQueries: 0, itemQueries: 0, customerAdds: 0, itemAdds: 0, invoices: 0, firstCustomerRequest: null, firstItemRequest: null }
const out1 = await drain(r1, { ticket, companyFile: 'PixelWire Ltd.QBW', customerExists: () => false, itemExists: () => false })
showCounters('round-1', r1)
assert(r1.firstCustomerRequest === 'query', 'customer goes to a name CHECK first (CustomerQuery before CustomerAdd)')
assert(r1.firstItemRequest === 'query', 'items go to a name CHECK first (ItemQuery before ItemAdd)')
assert(r1.customerQueries >= 1 && r1.customerAdds >= 1, `customer queried (${r1.customerQueries}) then created (${r1.customerAdds}) — not duplicated`)
assert(r1.itemQueries === 46 && r1.itemAdds === 46, `all 46 items queried then created (${r1.itemQueries} queries, ${r1.itemAdds} adds)`)
assert(r1.invoices === 3, 'all 3 sales invoiced (sale #1 + 2 inline-customer sales)')
assert(out1.drained, `round-1 queue drained — connector gets empty request (${out1.cycles} cycles)`)
const custAfter = await call('/api/customers')
assert(custAfter.json.customers.find((c) => c.name === 'Test Customer').qbStatus === 'SYNCED', 'customer marked SYNCED after create')
const itemsAfter = await call('/api/items')
assert(itemsAfter.json.items.every((i) => i.qbStatus === 'SYNCED'), 'all items marked SYNCED after create')

// company file name is remembered for display
const s1 = await call('/api/settings')
assert(s1.json.companyFile === 'PixelWire Ltd.QBW', `company file captured for display (${s1.json.companyFile})`)

const close = await qb('closeConnection', { ticket })
assert(close.includes('OK'), 'closeConnection OK')
const sales = await call('/api/sales')
const s1sale = sales.json.sales.find((x) => x.number === 1)
assert(s1sale.status === 'SYNCED' && s1sale.qbTxnId === '90001-TEST', 'sale #1 marked SYNCED with QuickBooks TxnID')
assert(Boolean(s1sale && (await call('/api/settings')).json.lastSync), 'last sync timestamp recorded')

// ─── Round 2: EXISTING company file — "Existing QB Customer" already lives
// in QuickBooks. The sync must link to it and NEVER send a CustomerAdd.
const close2 = await qb('authenticate', { strUserName: 'qb-connector', strPassword: 'connector-pass-1' })
const ticket2 = (close2.match(/<string>([0-9a-f-]{36})<\/string>/) || [])[1]
const cust2 = await call('/api/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Existing QB Customer', phone: '876-555-0200' }),
})
assert(cust2.status === 200 && cust2.json.customer.qbStatus === 'PENDING', 'round-2 customer created, queued for QB')

const r2 = { customerQueries: 0, itemQueries: 0, customerAdds: 0, itemAdds: 0, invoices: 0, firstCustomerRequest: null, firstItemRequest: null }
const out2 = await drain(r2, {
  ticket: ticket2,
  companyFile: 'PixelWire Ltd.QBW',
  customerExists: (name) => name === 'Existing QB Customer',
  itemExists: () => false,
})
showCounters('round-2', r2)
assert(r2.firstCustomerRequest === 'query' && r2.customerQueries === 1, 'round-2 customer queried once')
assert(r2.customerAdds === 0, `NO CustomerAdd for an existing customer — duplicate avoided (${r2.customerAdds} adds)`)
assert(out2.drained, 'round-2 queue drained')
const custAfter2 = await call('/api/customers')
const existing = custAfter2.json.customers.find((c) => c.name === 'Existing QB Customer')
assert(existing.qbStatus === 'SYNCED' && existing.qbListId === '80000099-EXISTING', `existing customer LINKED with QB ListID (${existing.qbListId})`)

await qb('closeConnection', { ticket: ticket2 })

// ─── Round 3 housekeeping: guards, customer delete, store catalog import ───

// a sale already pushed to QuickBooks cannot be edited (would double-count)
const editSynced = await call(`/api/sales/${s1sale.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ lines: [{ itemId: target.id, qty: 1 }] }),
})
assert(editSynced.status === 409, `editing a SYNCED sale is blocked (${(editSynced.json?.error || '').slice(0, 50)}...)`)
// …but it can still be deleted locally (with stock restored)
const delSynced = await call(`/api/sales/${s1sale.id}`, { method: 'DELETE' })
assert(delSynced.status === 200 && delSynced.json.wasSynced === true, 'SYNCED sale deletable — flagged wasSynced so the QB copy can be fixed')
assert((await call('/api/items')).json.items.find((i) => i.id === target.id).stock === 8, 'SYNCED sale delete restored its 2 units (6 → 8)')

// deleting a customer keeps the sales, re-labelled as Walk-in
const delMe = await call('/api/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Delete Me Customer', phone: '876-555-0300' }),
})
assert(delMe.status === 200, 'customer to delete created')
const delMeSale = await call('/api/sales', {
  method: 'POST',
  body: JSON.stringify({ customerId: delMe.json.customer.id, lines: [{ itemId: secondItem.id, qty: 1 }] }),
})
assert(delMeSale.status === 200, `sale #${delMeSale.json?.sale?.number} recorded for the doomed customer`)
const delCust = await call(`/api/customers/${delMe.json.customer.id}`, { method: 'DELETE' })
assert(delCust.status === 200 && delCust.json.detachedSales === 1, `customer deleted, ${delCust.json?.detachedSales} sale detached`)
const afterCustDel = await call('/api/sales')
assert(
  afterCustDel.json.sales.some((x) => x.number === delMeSale.json.sale.number && x.customer === null),
  'detached sale stays in history as Walk-in'
)
assert(!(await call('/api/customers')).json.customers.some((c) => c.id === delMe.json.customer.id), 'customer really gone from the list')

// store catalog import still flows in (names/prices refresh from the Vercel API)
const imp = await call('/api/items/import-store', { method: 'POST' })
assert(imp.status === 200 && imp.json.total === 46, `store import refreshed the catalog (${imp.json?.updated} updated, ${imp.json?.created} created of ${imp.json?.total})`)

console.log('\nDone.')
