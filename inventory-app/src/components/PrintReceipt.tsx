'use client'

import { useEffect, useState } from 'react'
import { btSupported, openPrintableReceipt, printViaBluetooth, type ReceiptData } from '@/lib/receipt'

/**
 * Bottom sheet that prints a receipt:
 *   - "Print via Bluetooth" — ESC/POS over Web Bluetooth (Chrome/Edge on Android)
 *   - "Print page"          — system print dialog with the logo (works everywhere)
 */
export default function PrintReceipt({
  receipt,
  onClose,
}: {
  receipt: ReceiptData
  onClose: () => void
}) {
  const [width, setWidth] = useState<'58' | '80'>('58')
  const [status, setStatus] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('pw_printer_width')
    if (saved === '58' || saved === '80') setWidth(saved)
  }, [])

  const cols = width === '58' ? 32 : 48

  const printBt = async () => {
    setErr('')
    setStatus('')
    setBusy(true)
    try {
      const name = await printViaBluetooth(receipt, cols)
      localStorage.setItem('pw_printer_width', width)
      setStatus(`Receipt sent to ${name}.`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Bluetooth print failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        className="bg-slate-900 border border-slate-700 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold text-white mb-1">Print receipt INV-{receipt.number}</h3>
        <p className="text-xs text-slate-500 mb-4">
          Turn the printer on and pair it in Bluetooth settings first if asked.
        </p>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Paper width</label>
          <div className="flex gap-2 mb-4">
            {(['58', '80'] as const).map((w) => (
              <button
                key={w}
                onClick={() => setWidth(w)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm transition ${
                  width === w
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {w} mm
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={printBt}
          disabled={busy}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
        >
          {busy ? 'Sending…' : 'Print via Bluetooth'}
        </button>
        <button
          onClick={() => openPrintableReceipt(receipt)}
          className="w-full mt-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg py-2.5 transition"
        >
          Print page (logo receipt)
        </button>

        {!btSupported() && (
          <p className="text-amber-400 text-xs mt-3">
            This browser does not support Bluetooth printing. Use Chrome on Android, or &quot;Print page&quot;.
          </p>
        )}
        {status && <p className="text-emerald-400 text-sm mt-3">{status}</p>}
        {err && <p className="text-red-400 text-sm mt-3">{err}</p>}

        <button onClick={onClose} className="w-full mt-4 text-slate-500 hover:text-slate-300 text-sm">
          Close
        </button>
      </div>
    </div>
  )
}
