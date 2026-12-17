import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  // Allow any host (the preview gateway sends its own Host header)
  allowedDevOrigins: ['*'],
  // This app is its own workspace — do not let Next infer the parent folder
  turbopack: {
    root: path.join(__dirname),
  },
}

export default nextConfig
