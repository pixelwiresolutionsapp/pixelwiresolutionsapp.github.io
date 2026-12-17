import { db } from './db'
import {
  customerAddXml,
  invoiceAddXml,
  itemNonInventoryAddXml,
  qbxmlEnvelope,
} from './qbxml'

/**
 * Sync pipeline for the QuickBooks Desktop Web Connector.
 *
 * Order matters: customers first (invoices reference them), then items,
 * then sales (invoices). One qbXML request is served per sendRequestXML
 * call; responses are matched back via the requestID.
 */

export type TaskKind = 'customer' | 'item' | 'sale'

export interface SyncTask {
  kind: TaskKind
  id: string
  xml: string
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.appSetting.findUnique({ where: { key } })
  return row?.value ?? null
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } })
}

/** Next pending piece of work, or null when the queue is empty. */
export async function nextTask(): Promise<SyncTask | null> {
  const pendingCustomer = await db.customer.findFirst({
    where: { qbStatus: 'PENDING' },
    orderBy: { createdAt: 'asc' },
  })
  if (pendingCustomer) {
    return {
      kind: 'customer',
      id: pendingCustomer.id,
      xml: qbxmlEnvelope(
        customerAddXml(`c-${pendingCustomer.id}`, {
          name: pendingCustomer.name,
          email: pendingCustomer.email,
          phone: pendingCustomer.phone,
          address: pendingCustomer.address,
          city: pendingCustomer.city,
          country: pendingCustomer.country,
          shipTo: pendingCustomer.shipTo,
        })
      ),
    }
  }

  const itemSyncOn = (await getSetting('qb_item_sync')) !== 'OFF'
  if (itemSyncOn) {
    const pendingItem = await db.item.findFirst({
      where: { qbStatus: 'PENDING', active: true },
      orderBy: { createdAt: 'asc' },
    })
    if (pendingItem) {
      const incomeAccount = (await getSetting('qb_income_account')) || 'Sales'
      return {
        kind: 'item',
        id: pendingItem.id,
        xml: qbxmlEnvelope(
          itemNonInventoryAddXml(
            `i-${pendingItem.id}`,
            { name: pendingItem.name, description: pendingItem.description, price: pendingItem.price },
            incomeAccount
          )
        ),
      }
    }
  }

  const pendingSale = await db.sale.findFirst({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    include: { lines: true, customer: true, user: true },
  })
  if (pendingSale) {
    const customerName = pendingSale.customer?.name || 'Walk-in customer'
    // The invoice needs the customer in QuickBooks; make sure it goes first.
    if (pendingSale.customer && !pendingSale.customer.qbListId && pendingSale.customer.qbStatus === 'PENDING') {
      return {
        kind: 'customer',
        id: pendingSale.customer.id,
        xml: qbxmlEnvelope(
          customerAddXml(`c-${pendingSale.customer.id}`, {
            name: pendingSale.customer.name,
            email: pendingSale.customer.email,
            phone: pendingSale.customer.phone,
            address: pendingSale.customer.address,
            city: pendingSale.customer.city,
            country: pendingSale.customer.country,
            shipTo: pendingSale.customer.shipTo,
          })
        ),
      }
    }
    return {
      kind: 'sale',
      id: pendingSale.id,
      xml: qbxmlEnvelope(
        invoiceAddXml(`s-${pendingSale.id}`, {
          number: pendingSale.number,
          customerName,
          memo: `Sale #${pendingSale.number} by ${pendingSale.user.name}`,
          lines: pendingSale.lines.map((l) => ({ name: l.nameSnap, qty: l.qty, unitPrice: l.unitPrice })),
        })
      ),
    }
  }

  return null
}

/** Apply a qbXML response for the task the session is currently on. */
export async function applyResponse(
  task: { kind: TaskKind; id: string },
  result: { statusCode: number; statusMessage?: string; listId?: string; txnId?: string }
): Promise<void> {
  if (task.kind === 'customer') {
    if (result.statusCode === 0 && result.listId) {
      await db.customer.update({
        where: { id: task.id },
        data: { qbListId: result.listId, qbStatus: 'SYNCED' },
      })
    } else {
      await db.customer.update({
        where: { id: task.id },
        data: { qbStatus: 'FAILED', qbListId: null },
      })
      await setSetting('qb_last_error', `Customer ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`)
    }
    return
  }
  if (task.kind === 'item') {
    if (result.statusCode === 0 && result.listId) {
      await db.item.update({
        where: { id: task.id },
        data: { qbListId: result.listId, qbStatus: 'SYNCED' },
      })
    } else {
      await db.item.update({
        where: { id: task.id },
        data: { qbStatus: 'FAILED' },
      })
      await setSetting('qb_last_error', `Item ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`)
    }
    return
  }
  // sale
  if (result.statusCode === 0 && result.txnId) {
    await db.sale.update({
      where: { id: task.id },
      data: { status: 'SYNCED', qbTxnId: result.txnId, syncedAt: new Date(), qbError: null },
    })
  } else {
    await db.sale.update({
      where: { id: task.id },
      data: { status: 'FAILED', qbError: `[${result.statusCode}] ${result.statusMessage || 'unknown error'}` },
    })
    await setSetting('qb_last_error', `Sale ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`)
  }
}

/** Rough progress: share of done vs pending work. */
export async function progressPercent(): Promise<number> {
  const [pc, pi, ps, dc, di, ds] = await Promise.all([
    db.customer.count({ where: { qbStatus: { not: 'SYNCED' } } }),
    db.item.count({ where: { qbStatus: { not: 'SYNCED' }, active: true } }),
    db.sale.count({ where: { status: { not: 'SYNCED' } } }),
    db.customer.count(),
    db.item.count(),
    db.sale.count(),
  ])
  const total = dc + di + ds
  const pending = pc + pi + ps
  if (total === 0) return 100
  return Math.max(1, Math.min(99, Math.round(((total - pending) / total) * 100)))
}
