import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Heart, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'

export const metadata: Metadata = {
  title: 'Donantes',
  description:
    `Tu donativo sostiene lugares gratuitos de ${T.servicio} para nuestra comunidad.`,
}

const BENEFITS = [
  {
    icon: Heart,
    color: 'text-brand-red',
    ring: 'bg-brand-red/10 border border-brand-red/25',
    title: `1 ${T.sesion.singular} = 1 persona acompañada`,
    desc: `El 100% de tu donativo se destina a sostener ${T.sesion.plural} gratuitas.`,
  },
  {
    icon: ShieldCheck,
    color: 'text-brand-teal',
    ring: 'bg-brand-teal/10 border border-brand-teal/25',
    title: 'Transparencia',
    desc: 'Publicamos un informe trimestral con el uso de los recursos recibidos.',
  },
  {
    icon: Sparkles,
    color: 'text-brand-teal',
    ring: 'bg-brand-teal/10 border border-brand-teal/25',
    title: 'Impacto medible',
    desc: `Sabrás cuántas ${T.sesion.plural} gratuitas habilitó tu aporte cada trimestre.`,
  },
]

export default function DonantesPage() {
  // Si los donativos están apagados (NEXT_PUBLIC_DONATIVOS_ACTIVOS=false), la página no existe.
  if (!siteConfig.donations.enabled) notFound()

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(55% 40% at 80% 0%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%), radial-gradient(45% 35% at 10% 70%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
        }}
      />
    <div className="relative mx-auto max-w-4xl px-4 py-14 md:py-20">
      <ScrollReveal>
        <Badge variant="teal" dot className="mb-3">Para donantes</Badge>
        <h1 className="font-titulos text-3xl md:text-5xl font-bold leading-tight">
          Donar a {siteConfig.name}
        </h1>
        <p className="mt-4 text-brand-muted text-lg max-w-2xl leading-relaxed">
          {`Tu aporte ayuda a sostener lugares con cuota gratuita de ${T.servicio}. Si quieres sumarte, aquí te contamos cómo.`}
        </p>
      </ScrollReveal>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {BENEFITS.map((b, i) => {
          const Icon = b.icon
          return (
            <ScrollReveal key={b.title} delay={i * 80}>
              <Card className="card-spotlight h-full border border-brand-border">
                <CardContent className="p-6">
                  <div className={`mb-4 inline-flex rounded-xl p-2.5 transition-transform duration-200 hover:scale-110 ${b.ring}`}>
                    <Icon className={b.color} size={22} />
                  </div>
                  <h3 className="font-titulos text-lg font-semibold">{b.title}</h3>
                  <p className="mt-1 text-sm text-brand-muted leading-relaxed">{b.desc}</p>
                </CardContent>
              </Card>
            </ScrollReveal>
          )
        })}
      </div>

      <ScrollReveal delay={220}>
        <Card className="mt-8 glass-card overflow-hidden">
          <div className="h-1 barra-acento w-full" aria-hidden />
          <CardContent className="p-8">
            <h2 className="font-titulos text-2xl font-bold">Cómo donar</h2>
            <p className="mt-3 text-sm text-brand-muted">
              Aceptamos donativos puntuales o recurrentes vía transferencia
              bancaria, así como en especie (insumos, libros, mobiliario).
            </p>
            <div className="mt-6 rounded-lg bg-brand-surface-2 p-5 text-sm border border-brand-border">
              <p className="font-medium text-brand-text">Datos bancarios</p>
              <ul className="mt-2 text-brand-muted space-y-1">
                {/* Datos de ejemplo: se configuran en src/config/site.ts */}
                <li>Beneficiario: {siteConfig.donations.beneficiary}</li>
                <li>Banco: {siteConfig.donations.bank}</li>
                <li>CLABE: {siteConfig.donations.clabe}</li>
                <li>Cuenta: {siteConfig.donations.account}</li>
              </ul>
            </div>
            <div className="mt-6">
              <a
                href={`mailto:${siteConfig.donations.email}?subject=Quiero%20donar`}
                className="inline-block"
              >
                <Button leftIcon={<Heart size={18} />} size="lg" className="btn-glow-teal">
                  Quiero hablar con donaciones
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </ScrollReveal>
    </div>
    </div>
  )
}
