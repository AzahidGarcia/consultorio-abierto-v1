import type { NextConfig } from 'next'

// Origen del proyecto Supabase configurado (sirve también para Supabase local,
// p. ej. http://127.0.0.1:54321, que no coincide con *.supabase.co).
const supabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').origin
  } catch {
    return ''
  }
})()
const supabaseWs = supabaseOrigin.replace(/^http/, 'ws')

// 'unsafe-eval' solo hace falta en desarrollo (React Refresh). En producción
// se quita: así un script inyectado no puede usar eval() ni new Function().
const isDev = process.env.NODE_ENV !== 'production'

const CSP = [
  "default-src 'self'",
  // Next.js requires unsafe-inline for its runtime script bootstrapping
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  // Las fuentes se autoalojan con next/font (ver app/layout.tsx)
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://*.supabase.co ${supabaseOrigin}`.trim(),
  // Supabase REST + Realtime (wss)
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co ${supabaseOrigin} ${supabaseWs}`.trim(),
  "font-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
