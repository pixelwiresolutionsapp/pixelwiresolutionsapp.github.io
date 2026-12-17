'use client'

import { useEffect } from 'react'

/**
 * PWA service worker lifecycle.
 *
 * - Production build: register /sw.js for the offline shell.
 * - Dev server: unregister any previously installed worker and drop its
 *   caches — the worker caches unhashed dev chunks cache-first, which
 *   would otherwise serve stale page bundles after every code change.
 */
export default function SwRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    } else {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {})
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) => keys.forEach((k) => caches.delete(k)))
          .catch(() => {})
      }
    }
  }, [])
  return null
}
