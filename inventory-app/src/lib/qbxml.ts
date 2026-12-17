/**
 * qbXML builders and response parsing for the QuickBooks Desktop
 * Web Connector bridge.
 *
 * All requests go out in qbXML 13.0 envelopes; the Web Connector relays
 * them to a running QuickBooks Desktop company file.
 */

import { XMLParser } from 'fast-xml-parser'

export function qbxmlEnvelope(requests: string, onError = 'continueOnError'): string {
  return (
    `<?xml version="1.0" encoding="utf-8"?><?qbxml version="13.0"?>\n` +
    `<QBXML>\n<QBXMLMsgsRq onError="${onError}">\n${requests}\n</QBXMLMsgsRq>\n</QBXML>`
  )
}

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// ─── Request builders ───

export function customerAddXml(id: string, c: {
  name: string
  email?: string | null
  phone?: string | null
  address?: string | null
  city?: string | null
  country?: string | null
  shipTo?: string | null
}): string {
  const name = c.name.slice(0, 41) // QB Name limit is 41 chars
  const bill = c.address
    ? `<BillAddress><Addr1>${esc(c.address)}</Addr1>` +
      (c.city ? `<City>${esc(c.city)}</City>` : '') +
      `<Country>${esc(c.country || 'Jamaica')}</Country></BillAddress>`
    : ''
  // "Ship to" defaults to the billing address inside QuickBooks when blank,
  // so only send a ShipAddress block when the customer has one on file.
  const ship = c.shipTo
    ? `<ShipAddress><Addr1>${esc(c.shipTo)}</Addr1>` +
      `<Country>${esc(c.country || 'Jamaica')}</Country></ShipAddress>`
    : ''
  return (
    `<CustomerAddRq requestID="${esc(id)}">` +
    `<CustomerAdd>` +
    `<Name>${esc(name)}</Name>` +
    (c.email ? `<Email>${esc(c.email)}</Email>` : '') +
    (c.phone ? `<Phone>${esc(c.phone)}</Phone>` : '') +
    bill +
    ship +
    `</CustomerAdd></CustomerAddRq>`
  )
}

export function itemNonInventoryAddXml(
  id: string,
  item: { name: string; description?: string | null; price: number },
  incomeAccount: string
): string {
  const name = item.name.slice(0, 31) // QB item Name limit is 31 chars
  return (
    `<ItemNonInventoryAddRq requestID="${esc(id)}">` +
    `<ItemNonInventoryAdd>` +
    `<Name>${esc(name)}</Name>` +
    (item.description ? `<Description>${esc(item.description.slice(0, 200))}</Description>` : '') +
    `<SalesOrPurchase><Desc>${esc((item.description || item.name).slice(0, 200))}</Desc>` +
    `<Price>${item.price.toFixed(2)}</Price>` +
    `<AccountRef><FullName>${esc(incomeAccount)}</FullName></AccountRef>` +
    `</SalesOrPurchase>` +
    `</ItemNonInventoryAdd></ItemNonInventoryAddRq>`
  )
}

export function invoiceAddXml(
  id: string,
  sale: {
    number: number
    customerName: string
    memo: string
    lines: { name: string; qty: number; unitPrice: number }[]
  }
): string {
  const lines = sale.lines
    .map(
      (l) =>
        `<InvoiceLineAdd>` +
        `<ItemRef><FullName>${esc(l.name.slice(0, 31))}</FullName></ItemRef>` +
        `<Desc>${esc(l.name)}</Desc>` +
        `<Quantity>${l.qty}</Quantity>` +
        `<Rate>${l.unitPrice.toFixed(2)}</Rate>` +
        `</InvoiceLineAdd>`
    )
    .join('\n')
  return (
    `<InvoiceAddRq requestID="${esc(id)}">` +
    `<InvoiceAdd>` +
    `<CustomerRef><FullName>${esc(sale.customerName.slice(0, 41))}</FullName></CustomerRef>` +
    `<TxnDate>${new Date().toISOString().slice(0, 10)}</TxnDate>` +
    `<RefNumber>INV-${sale.number}</RefNumber>` +
    `<Memo>${esc(sale.memo)}</Memo>` +
    lines +
    `</InvoiceAdd></InvoiceAddRq>`
  )
}

// ─── Response parsing ───

export interface QbResponseResult {
  requestId?: string
  statusCode: number
  statusMessage?: string
  listId?: string
  txnId?: string
  kind: 'CustomerAddRs' | 'ItemNonInventoryAddRs' | 'InvoiceAddRs' | 'Unknown'
}

/**
 * Parse a qbXML response document (QBXML > QBXMLMsgsRs) into per-request results.
 */
export function parseQbResponse(xml: string): QbResponseResult[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', removeNSPrefix: true })
  let doc: Record<string, unknown>
  try {
    doc = parser.parse(xml)
  } catch {
    return []
  }
  const qbxml = doc['QBXML'] as Record<string, unknown> | undefined
  const rs = qbxml?.['QBXMLMsgsRs'] as Record<string, unknown> | undefined
  if (!rs) return []

  const out: QbResponseResult[] = []
  const known = ['CustomerAddRs', 'ItemNonInventoryAddRs', 'InvoiceAddRs']
  for (const key of known) {
    const arr = rs[key]
    const list = Array.isArray(arr) ? arr : arr ? [arr] : []
    for (const node of list) {
      const n = node as Record<string, unknown>
      const status = Number(n['@_statusCode'] ?? 0)
      out.push({
        requestId: n['@_requestID'] ? String(n['@_requestID']) : undefined,
        statusCode: status,
        statusMessage: status !== 0 ? String(n['@_statusMessage'] ?? '') : undefined,
        listId: (n['ListID'] ?? undefined) as string | undefined,
        txnId: (n['TxnID'] ?? undefined) as string | undefined,
        kind: key as QbResponseResult['kind'],
      })
    }
  }
  return out
}
