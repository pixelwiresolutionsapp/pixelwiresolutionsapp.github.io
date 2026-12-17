import { NextRequest, NextResponse } from 'next/server'
import { XMLParser, XMLBuilder } from 'fast-xml-parser'
import { randomUUID } from 'crypto'
import { db } from '@/lib/db'
import { verifyPassword } from '@/lib/auth'
import { applyResponse, nextTask, progressPercent } from '@/lib/qb-sync'

/**
 * QuickBooks Desktop Web Connector SOAP endpoint.
 *
 * Implements the QBWC SDK service contract:
 *   serverVersion, clientVersion, authenticate, sendRequestXML,
 *   receiveResponseXML, getLastError, connectionError, closeConnection.
 * Namespace: http://developer.intuit.com/
 */

const NS = 'xmlns="http://developer.intuit.com/"'

function soapResponse(body: string): NextResponse {
  return new NextResponse(
    `<?xml version="1.0" encoding="utf-8"?>` +
      `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">` +
      `<soap:Body>${body}</soap:Body></soap:Envelope>`,
    { status: 200, headers: { 'Content-Type': 'text/xml; charset=utf-8' } }
  )
}

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function parseRequest(xml: string): Record<string, unknown> {
  const parser = new XMLParser({
    ignoreAttributes: true,
    removeNSPrefix: true,
    parseTagValue: false,
  })
  const doc = parser.parse(xml) as Record<string, unknown>
  const envelope = (doc['soap:Envelope'] || doc['Envelope']) as Record<string, unknown> | undefined
  const body = (envelope?.['soap:Body'] || envelope?.['Body']) as Record<string, unknown> | undefined
  if (!body) return {}
  const method = Object.keys(body)[0]
  return { method, ...(body[method] as Record<string, unknown> | undefined) }
}

async function wcAuth(user: string, password: string): Promise<boolean> {
  const settings = await db.appSetting.findMany({ where: { key: { in: ['wc_username', 'wc_password'] } } })
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  if (!map['wc_username'] || !map['wc_password']) return false
  return user === map['wc_username'] && verifyPassword(password, map['wc_password'])
}

export async function POST(req: NextRequest) {
  const xml = await req.text()
  let reqData: Record<string, unknown>
  try {
    reqData = parseRequest(xml)
  } catch {
    return soapResponse('<soapFault/>')
  }
  const method = String(reqData['method'] || '')
  const str = (k: string): string => (reqData[k] == null ? '' : String(reqData[k]))

  switch (method) {
    case 'serverVersion':
      return soapResponse(`<serverVersionResponse ${NS}><serverVersionResult>13.0.0.0</serverVersionResult></serverVersionResponse>`)

    case 'clientVersion':
      // Empty string = version supported
      return soapResponse(`<clientVersionResponse ${NS}><clientVersionResult></clientVersionResult></clientVersionResponse>`)

    case 'authenticate': {
      const ok = await wcAuth(str('strUserName'), str('strPassword'))
      if (!ok) {
        return soapResponse(`<authenticateResponse ${NS}><authenticateResult><string>nvu</string><string></string></authenticateResult></authenticateResponse>`)
      }
      const ticket = randomUUID()
      await db.wcSession.create({
        data: { ticket, user: str('strUserName'), company: 'default' },
      })
      // [ticket, "" = use the company file currently open in QB, -1 = default policy]
      return soapResponse(
        `<authenticateResponse ${NS}><authenticateResult><string>${ticket}</string><string></string><string>-1</string></authenticateResult></authenticateResponse>`
      )
    }

    case 'sendRequestXML': {
      const session = await db.wcSession.findUnique({ where: { ticket: str('ticket') } })
      if (!session) return soapResponse(`<sendRequestXMLResponse ${NS}><sendRequestXMLResult></sendRequestXMLResult></sendRequestXMLResponse>`)
      const task = await nextTask()
      if (!task) {
        await db.wcSession.update({ where: { ticket: session.ticket }, data: { taskIndex: 0, progress: 100 } })
        return soapResponse(`<sendRequestXMLResponse ${NS}><sendRequestXMLResult></sendRequestXMLResult></sendRequestXMLResponse>`)
      }
      await db.wcSession.update({
        where: { ticket: session.ticket },
        data: { taskIndex: session.taskIndex + 1, lastError: null },
      })
      // The requestID prefix inside the XML maps the response back to the record
      return soapResponse(
        `<sendRequestXMLResponse ${NS}><sendRequestXMLResult>${esc(task.xml)}</sendRequestXMLResult></sendRequestXMLResponse>`
      )
    }

    case 'receiveResponseXML': {
      const session = await db.wcSession.findUnique({ where: { ticket: str('ticket') } })
      if (!session) return soapResponse(`<receiveResponseXMLResponse ${NS}><receiveResponseXMLResult><int>0</int></receiveResponseXMLResult></receiveResponseXMLResponse>`)
      // The QBWC usually sends the qbXML response as an escaped string; some
      // clients (and our tests) send it as nested XML — normalize both.
      const raw = reqData['response']
      let response = ''
      if (typeof raw === 'string') {
        response = raw
      } else if (raw && typeof raw === 'object') {
        const clean = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
        const stripPI = (node: unknown): void => {
          if (Array.isArray(node)) {
            node.forEach(stripPI)
          } else if (node && typeof node === 'object') {
            for (const key of Object.keys(node as Record<string, unknown>)) {
              if (key.startsWith('?')) delete (node as Record<string, unknown>)[key]
              else stripPI((node as Record<string, unknown>)[key])
            }
          }
        }
        stripPI(clean)
        try {
          response = new XMLBuilder({ ignoreAttributes: false, attributeNamePrefix: '@_', format: false }).build(clean)
        } catch {
          response = ''
        }
      }
      const { parseQbResponse } = await import('@/lib/qbxml')
      const results = parseQbResponse(response)
      for (const r of results) {
        const rid = r.requestId || ''
        const kind = rid.startsWith('c-') ? 'customer' : rid.startsWith('i-') ? 'item' : rid.startsWith('s-') ? 'sale' : null
        if (!kind) continue
        await applyResponse({ kind: kind as 'customer' | 'item' | 'sale', id: rid.slice(2) }, r)
      }
      const remaining = await nextTask()
      const pct = remaining ? await progressPercent() : 100
      return soapResponse(`<receiveResponseXMLResponse ${NS}><receiveResponseXMLResult><int>${pct}</int></receiveResponseXMLResult></receiveResponseXMLResponse>`)
    }

    case 'getLastError': {
      const lastError = await db.appSetting.findUnique({ where: { key: 'qb_last_error' } })
      return soapResponse(`<getLastErrorResponse ${NS}><getLastErrorResult>${esc(lastError?.value || 'No error')}</getLastErrorResult></getLastErrorResponse>`)
    }

    case 'connectionError':
      return soapResponse(`<connectionErrorResponse ${NS}><connectionErrorResult>done</connectionErrorResult></connectionErrorResponse>`)

    case 'closeConnection': {
      await db.wcSession.deleteMany({ where: { ticket: str('ticket') } })
      await db.appSetting.upsert({
        where: { key: 'qb_last_sync' },
        create: { key: 'qb_last_sync', value: new Date().toISOString() },
        update: { value: new Date().toISOString() },
      })
      return soapResponse(`<closeConnectionResponse ${NS}><closeConnectionResult>OK</closeConnectionResult></closeConnectionResponse>`)
    }

    default:
      return soapResponse(`<unknownResponse ${NS}></unknownResponse>`)
  }
}
