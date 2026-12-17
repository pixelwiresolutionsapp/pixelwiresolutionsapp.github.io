'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Barcode scanner using the native BarcodeDetector API when available
 * (Chrome on Android and Windows) with an html5-qrcode fallback.
 */
export default function BarcodeScanner({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void
  onClose: () => void
}) {
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)
  const stopped = useRef(false)

  useEffect(() => {
    stopped.current = false

    async function start() {
      try {
        // Prefer the native detector (fast, low battery)
        const w = window as unknown as { BarcodeDetector?: new (opts?: { formats?: string[] }) => { detect: (v: unknown) => Promise<{ rawValue: string }[]> } }
        if ('BarcodeDetector' in w) {
          const detector = new w.BarcodeDetector!({
            formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code', 'itf'],
          })
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          })
          const video = document.createElement('video')
          video.setAttribute('playsinline', 'true')
          video.srcObject = stream
          await video.play()
          if (containerRef.current) containerRef.current.appendChild(video)
          video.style.width = '100%'
          video.style.maxWidth = '480px'
          video.style.borderRadius = '12px'

          const tick = async () => {
            if (stopped.current) {
              stream.getTracks().forEach((t) => t.stop())
              return
            }
            try {
              const codes = await detector.detect(video)
              if (codes.length > 0) {
                stopped.current = true
                stream.getTracks().forEach((t) => t.stop())
                setScanning(false)
                onDetected(codes[0].rawValue)
                return
              }
            } catch {
              /* frame skipped */
            }
            setTimeout(tick, 250)
          }
          tick()
          return
        }

        // Fallback: html5-qrcode
        const { Html5Qrcode } = await import('html5-qrcode')
        const scanner = new Html5Qrcode('scanner-box')
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 260, height: 160 } },
          (decoded) => {
            if (stopped.current) return
            stopped.current = true
            scanner.stop().catch(() => {})
            setScanning(false)
            onDetected(decoded)
          },
          () => {
            /* per-frame decode miss */
          }
        )
      } catch (e) {
        setError(
          e instanceof Error && e.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access and try again.'
            : 'Could not start the camera on this device. You can type the barcode instead.'
        )
        setScanning(false)
      }
    }

    start()
    return () => {
      stopped.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-slate-900 rounded-2xl p-4 w-full max-w-md text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Scan barcode</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl leading-none px-2">
            ×
          </button>
        </div>
        <div ref={containerRef} id="scanner-box" className="flex justify-center min-h-40" />
        {scanning && <p className="text-center text-xs text-slate-400 mt-3">Point the camera at the barcode…</p>}
        {error && <p className="text-center text-xs text-amber-400 mt-3">{error}</p>}
        <p className="text-center text-xs text-slate-500 mt-3">Tap outside to cancel</p>
      </div>
    </div>
  )
}
