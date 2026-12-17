import type { Metadata, Viewport } from 'next'
import SwRegister from '@/components/SwRegister'
import './globals.css'

export const metadata: Metadata = {
  title: 'PixelWire Inventory',
  description: 'Inventory, customers and QuickBooks Desktop sync for PixelWire Solutions',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'PW Inventory' },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#020617',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <SwRegister />
      </body>
    </html>
  )
}
