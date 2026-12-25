import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/layout/logo'
import { ArrowLeft } from 'lucide-react'
import { getT } from '@/lib/idiomas/servidor'

export default async function NotFound() {
  const { t } = await getT()
  return (
    <main className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden bg-brand-bg">
      {/* Ambient blobs */}
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 12%, transparent) 0%, transparent 70%)',
          filter: 'blur(60px)',
          top: '10%',
          left: '-80px',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          width: '320px',
          height: '320px',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 6%, transparent) 0%, transparent 70%)',
          filter: 'blur(50px)',
          bottom: '10%',
          right: '-60px',
        }}
      />

      <div className="relative z-10 text-center max-w-md auth-card-enter">
        <Logo size="lg" className="justify-center" />
        <h1 className="mt-8 font-titulos text-7xl font-extrabold texto-destacado leading-none">
          404
        </h1>
        <p className="mt-4 text-brand-muted text-lg leading-relaxed">
          {t('No encontramos lo que buscabas. Quizá la página fue movida o nunca existió.')}
        </p>
        <Link href="/" className="mt-8 inline-block">
          <Button size="lg" leftIcon={<ArrowLeft size={18} />} variant="outline">
            {t('Volver al inicio')}
          </Button>
        </Link>
      </div>
    </main>
  )
}
