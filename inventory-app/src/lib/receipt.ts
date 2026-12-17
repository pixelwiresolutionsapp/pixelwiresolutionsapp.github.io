/**
 * Bluetooth receipt printing (ESC/POS) for PixelWire Solutions.
 *
 * Works over Web Bluetooth (Chrome / Edge on Android — the typical shop
 * phone) against common 58 mm / 80 mm Bluetooth thermal printers that
 * speak ESC/POS. When Web Bluetooth is not available (iPhone, desktop
 * without the flag) the caller can fall back to openPrintableReceipt(),
 * which renders the same receipt as a printable page with the logo.
 */

export interface ReceiptCustomer {
  name: string
  phone?: string | null
  address?: string | null
  city?: string | null
  shipTo?: string | null
}

export interface ReceiptLine {
  name: string
  qty: number
  unitPrice: number
  lineTotal: number
}

export interface ReceiptData {
  number: number
  createdAt: string | Date
  cashier?: string
  customer?: ReceiptCustomer | null
  lines: ReceiptLine[]
  total: number
}

export const SHOP_NAME = 'PIXELWIRE SOLUTIONS'
export const SHOP_TAGLINE = 'Connecting Technology, Driving Success.'

const money = (n: number) => `$${n.toFixed(2)}`

// ─── Web Bluetooth capability ───

export function btSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator
}

// ─── ESC/POS receipt builder ───

const ESC = 0x1b
const GS = 0x1d

function asciiOnly(s: string): string {
  // Thermal printer charsets choke on emoji/curly quotes — keep it plain
  return s
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7e]/g, '')
}

function wrap(s: string, width: number): string[] {
  const words = asciiOnly(s).split(/\s+/).filter(Boolean)
  const out: string[] = []
  let line = ''
  for (const w of words) {
    if (!line) line = w
    else if ((line + ' ' + w).length <= width) line += ' ' + w
    else {
      out.push(line)
      line = w
    }
  }
  if (line) out.push(line)
  return out.length ? out : ['']
}

function leftRight(left: string, right: string, width: number): string {
  const l = asciiOnly(left)
  const r = asciiOnly(right)
  const space = Math.max(1, width - l.length - r.length)
  return l + ' '.repeat(space) + r
}

/** Build the full ESC/POS byte stream for a receipt. */
export function escposReceipt(data: ReceiptData, cols = 32): Uint8Array {
  const bytes: number[] = []
  const push = (...b: number[]) => bytes.push(...b)
  const text = (s: string) => {
    for (const ch of asciiOnly(s)) bytes.push(ch.charCodeAt(0) & 0xff)
  }
  const nl = () => push(0x0a)

  // Initialize printer
  push(ESC, 0x40)
  // Center + double height/width for the shop name
  push(ESC, 0x61, 0x01) // align center
  push(ESC, 0x21, 0x38) // double height + double width
  text(SHOP_NAME)
  nl()
  push(ESC, 0x21, 0x00) // normal size
  text(SHOP_TAGLINE.toUpperCase())
  nl()
  nl()
  // Left align for the body
  push(ESC, 0x61, 0x00)
  text('='.repeat(cols))
  nl()

  const when = new Date(data.createdAt)
  text(leftRight(`Receipt #INV-${data.number}`, when.toLocaleDateString(), cols))
  nl()
  text(
    leftRight(
      when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      data.cashier ? `By ${data.cashier}` : '',
      cols
    )
  )
  nl()
  text('-'.repeat(cols))
  nl()

  // Customer block
  if (data.customer) {
    text('Bill to:')
    nl()
    for (const l of wrap(data.customer.name, cols)) {
      text(l)
      nl()
    }
    if (data.customer.phone) {
      text(`Tel: ${data.customer.phone}`)
      nl()
    }
    const billAddr = [data.customer.address, data.customer.city].filter(Boolean).join(', ')
    if (billAddr) {
      for (const l of wrap(`Addr: ${billAddr}`, cols)) {
        text(l)
        nl()
      }
    }
    if (data.customer.shipTo) {
      text('Ship to:')
      nl()
      for (const l of wrap(data.customer.shipTo, cols)) {
        text(l)
        nl()
      }
    }
    text('-'.repeat(cols))
    nl()
  }

  // Items
  for (const l of data.lines) {
    for (const nameLine of wrap(`${l.qty} x ${l.name}`, cols - 1)) {
      text(nameLine)
      nl()
    }
    text(leftRight('', money(l.lineTotal), cols))
    nl()
  }
  text('-'.repeat(cols))
  nl()
  push(ESC, 0x21, 0x20) // double height for the total
  text(leftRight('TOTAL', money(data.total), cols))
  nl()
  push(ESC, 0x21, 0x00)
  text('='.repeat(cols))
  nl()
  nl()
  // Footer
  push(ESC, 0x61, 0x01)
  text('Thank you for your business!')
  nl()
  nl()
  nl()
  // Partial cut
  push(GS, 0x56, 0x42, 0x00)

  return new Uint8Array(bytes)
}

// ─── Web Bluetooth transport ───

interface BtChar {
  writeValue(value: BufferSource): Promise<void>
}
interface BtService {
  getCharacteristic(uuid: string): Promise<BtChar>
}
interface BtServer {
  connect(): Promise<BtServer>
  getPrimaryService(uuid: string): Promise<BtService>
  getPrimaryServices(): Promise<BtServiceLike[]>
}
interface BtServiceLike {
  getCharacteristics(): Promise<{
    uuid?: string
    properties?: { write?: boolean; writeWithoutResponse?: boolean }
    writeValue?(v: BufferSource): Promise<void>
  }[]>
}
interface BtDevice {
  name?: string
  gatt?: BtServer
}

interface BluetoothNav {
  requestDevice(opts: {
    acceptAllDevices?: boolean
    filters?: { services?: string[]; namePrefix?: string }[]
    optionalServices?: string[]
  }): Promise<BtDevice>
}

/** Known service/characteristic pairs used by popular thermal printers. */
const PRINTER_PROFILES = [
  {
    service: '000018f0-0000-1000-8000-00805f9b34fb',
    char: '00002af1-0000-1000-8000-00805f9b34fb',
  },
  {
    service: '0000ff00-0000-1000-8000-00805f9b34fb',
    char: '0000ff02-0000-1000-8000-00805f9b34fb',
  },
  {
    service: 'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    char: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  },
]
const KNOWN_SERVICES = PRINTER_PROFILES.map((p) => p.service)

async function chunkedWrite(ch: BtChar, payload: Uint8Array): Promise<void> {
  const tryChunks = async (size: number) => {
    for (let i = 0; i < payload.length; i += size) {
      await ch.writeValue(payload.slice(i, i + size))
    }
  }
  try {
    await tryChunks(180)
  } catch {
    // Old printers with small BLE MTU — fall back to safe 20-byte writes
    await tryChunks(20)
  }
}

/**
 * Ask the user to pick a Bluetooth printer, connect and print.
 * Resolves with the printer name on success, throws with a readable
 * message when anything goes wrong.
 */
export async function printViaBluetooth(data: ReceiptData, cols = 32): Promise<string> {
  if (!btSupported()) {
    throw new Error('Bluetooth printing needs Chrome or Edge on Android. Use "Print page" instead.')
  }
  const bt = (navigator as unknown as { bluetooth: BluetoothNav }).bluetooth
  let device: BtDevice
  try {
    device = await bt.requestDevice({ acceptAllDevices: true, optionalServices: KNOWN_SERVICES })
  } catch {
    throw new Error('No printer selected.')
  }
  if (!device.gatt) throw new Error(`${device.name || 'Printer'} does not support Bluetooth printing.`)

  const server = await device.gatt.connect()

  // Try the known profiles first, then scan any writable characteristic.
  let characteristic: BtChar | null = null
  for (const p of PRINTER_PROFILES) {
    try {
      const svc = await server.getPrimaryService(p.service)
      characteristic = await svc.getCharacteristic(p.char)
      break
    } catch {
      /* try the next profile */
    }
  }
  if (!characteristic) {
    const services = await server.getPrimaryServices()
    outer: for (const svc of services) {
      const chars = await svc.getCharacteristics()
      for (const c of chars) {
        if (c.properties?.write || c.properties?.writeWithoutResponse) {
          if (c.writeValue) {
            characteristic = c as BtChar
            break outer
          }
        }
      }
    }
  }
  if (!characteristic) throw new Error(`${device.name || 'Printer'} has no writable print channel.`)

  const payload = escposReceipt(data, cols)
  await chunkedWrite(characteristic, payload)
  return device.name || 'Bluetooth printer'
}

// ─── Browser print fallback (works everywhere, includes the logo) ───

export function openPrintableReceipt(data: ReceiptData): void {
  const when = new Date(data.createdAt)
  const esc = (s: unknown) =>
    String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const rows = data.lines
    .map(
      (l) => `<tr>
        <td>${esc(l.qty)} × ${esc(l.name)}</td>
        <td class="r">${money(l.lineTotal)}</td>
      </tr>`
    )
    .join('')
  const c = data.customer
  const custBlock = c
    ? `<div class="cust">
        <p><strong>${esc(c.name)}</strong></p>
        ${c.phone ? `<p>Tel: ${esc(c.phone)}</p>` : ''}
        ${c.address || c.city ? `<p>Addr: ${esc([c.address, c.city].filter(Boolean).join(', '))}</p>` : ''}
        ${c.shipTo ? `<p>Ship to: ${esc(c.shipTo)}</p>` : ''}
      </div>`
    : '<p class="cust">Walk-in customer</p>'

  const html = `<!doctype html><html><head><meta charset="utf-8">
<title>Receipt INV-${esc(data.number)} — ${esc(SHOP_NAME)}</title>
<style>
  @page { margin: 8mm; }
  body { font-family: 'Courier New', monospace; color: #111; max-width: 80mm; margin: 0 auto; }
  .head { text-align: center; }
  .head img { width: 130px; margin-bottom: 4px; }
  .head h1 { font-size: 15px; margin: 2px 0; letter-spacing: 1px; }
  .head p { font-size: 10px; margin: 0; color: #333; }
  hr { border: none; border-top: 1px dashed #444; margin: 8px 0; }
  .meta { font-size: 11px; }
  .meta div { display: flex; justify-content: space-between; }
  .cust { font-size: 11px; margin: 6px 0; }
  .cust p { margin: 1px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  td { padding: 2px 0; vertical-align: top; }
  .r { text-align: right; white-space: nowrap; }
  .total { font-size: 14px; font-weight: bold; display: flex; justify-content: space-between; border-top: 2px solid #111; padding-top: 4px; margin-top: 4px; }
  .foot { text-align: center; font-size: 10px; margin-top: 10px; color: #333; }
</style></head><body>
<div class="head">
  <img src="/pixelwire-logo.png" alt="${esc(SHOP_NAME)}" />
  <h1>${esc(SHOP_NAME)}</h1>
  <p>${esc(SHOP_TAGLINE)}</p>
</div>
<hr>
<div class="meta">
  <div><span>Receipt #INV-${esc(data.number)}</span><span>${esc(when.toLocaleDateString())}</span></div>
  <div><span>${esc(when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</span><span>${esc(data.cashier ? 'By ' + data.cashier : '')}</span></div>
</div>
<hr>
${custBlock}
<hr>
<table>${rows}</table>
<hr>
<div class="total"><span>TOTAL</span><span>${money(data.total)}</span></div>
<p class="foot">Thank you for your business!</p>
<script>window.onload = function () { setTimeout(function () { window.print() }, 250) }</script>
</body></html>`

  const w = window.open('', '_blank')
  if (!w) {
    alert('Allow pop-ups to print the receipt.')
    return
  }
  w.document.write(html)
  w.document.close()
}
