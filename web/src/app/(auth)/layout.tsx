import { SelectorIdioma } from '@/components/shared/selector-idioma'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-8 bg-brand-bg overflow-hidden">
      {/* Ambient blobs */}
      <div
        aria-hidden
        className="ambient-blob ambient-blob-1 pointer-events-none"
        style={{
          width: '480px',
          height: '480px',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 18%, transparent) 0%, transparent 70%)',
          filter: 'blur(64px)',
          top: '-80px',
          left: '-100px',
        }}
      />
      <div
        aria-hidden
        className="ambient-blob ambient-blob-2 pointer-events-none"
        style={{
          width: '380px',
          height: '380px',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 10%, transparent) 0%, transparent 70%)',
          filter: 'blur(56px)',
          bottom: '-60px',
          right: '-80px',
        }}
      />
      <div
        aria-hidden
        className="ambient-blob ambient-blob-3 pointer-events-none"
        style={{
          width: '220px',
          height: '220px',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 6%, transparent) 0%, transparent 70%)',
          filter: 'blur(40px)',
          top: '40%',
          right: '15%',
        }}
      />

      {/* Grain overlay */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          opacity: 0.03,
          mixBlendMode: 'overlay',
        }}
      />

      <div className="relative z-10 w-full max-w-md auth-card-enter">
        {children}
        <SelectorIdioma className="mt-4 flex justify-center" />
      </div>
    </div>
  )
}
