import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

/**
 * Download the .QWC file that registers this app inside QuickBooks Web
 * Connector on the user's Windows PC. Admin session required.
 */

export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!user || user.role !== 'ADMIN') {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  // Stable GUIDs so re-downloads don't create duplicate registrations
  let ownerId = await db.appSetting.findUnique({ where: { key: 'qb_owner_id' } })
  let fileId = await db.appSetting.findUnique({ where: { key: 'qb_file_id' } })
  if (!ownerId) {
    ownerId = await db.appSetting.create({ data: { key: 'qb_owner_id', value: `{${randomUUID().toUpperCase()}}` } })
  }
  if (!fileId) {
    fileId = await db.appSetting.create({ data: { key: 'qb_file_id', value: `{${randomUUID().toUpperCase()}}` } })
  }

  const wcUsername = (await db.appSetting.findUnique({ where: { key: 'wc_username' } }))?.value || ''
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000'
  const proto = req.headers.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https')
  const appUrl = `${proto}://${host}/api/qbwc`

  const xml =
    `<?xml version="1.0" encoding="utf-8"?>\n` +
    `<QBWCXML>\n` +
    `  <AppName>PixelWire Inventory Sync</AppName>\n` +
    `  <AppID></AppID>\n` +
    `  <AppURL>${appUrl}</AppURL>\n` +
    `  <AppDescription>Syncs sales, customers and items from the PixelWire inventory app into QuickBooks Desktop</AppDescription>\n` +
    `  <AppSupport>${proto}://${host}/quickbooks</AppSupport>\n` +
    `  <UserName>${wcUsername}</UserName>\n` +
    `  <OwnerID>${ownerId.value}</OwnerID>\n` +
    `  <FileID>${fileId.value}</FileID>\n` +
    `  <QBType>QBFS</QBType>\n` +
    `  <Scheduler>\n` +
    `    <RunEveryNMinutes>10</RunEveryNMinutes>\n` +
    `  </Scheduler>\n` +
    `</QBWCXML>\n`

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-qwc+xml; charset=utf-8',
      'Content-Disposition': 'attachment; filename="PixelWire-Inventory-Sync.qwc"',
    },
  })
}
