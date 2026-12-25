import type { Metadata } from 'next'
import { MessageCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { siteConfig } from '@/config/site'
import { NICHO, T } from '@/config/nichos'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return {
  title: t('Cómo agendar'),
  description: t('Pasos para agendar tu {sesion} en {nombre}.', { nombre: siteConfig.name }),
}
}

const STEPS = [
  {
    n: '01',
    color: 'brand-teal',
    gradient: marca('from-brand-teal/20 to-brand-teal/5'),
    border: 'border-brand-teal/35',
    text: 'text-brand-teal',
    title: marca('Escríbenos por WhatsApp'),
    desc: marca('Cuéntanos en pocas palabras qué buscas. Te responde una persona del equipo de coordinación, no un bot.'),
  },
  {
    n: '02',
    color: 'brand-teal',
    gradient: marca('from-brand-teal/20 to-brand-teal/5'),
    border: 'border-brand-teal/35',
    text: 'text-brand-teal',
    title: marca('Definimos tu cuota'),
    desc: marca('Conversamos sobre tu situación para ajustar una cuota sostenible para ti, desde la cuota base hasta lugares completamente gratuitos.'),
  },
  {
    n: '03',
    color: 'brand-teal',
    gradient: marca('from-brand-teal/20 to-brand-teal/5'),
    border: 'border-brand-teal/35',
    text: 'text-brand-teal',
    title: marca('Te asignamos {profesional}'),
    desc: marca('Según tus necesidades y disponibilidad, buscamos {profesional} con el perfil más adecuado. Puedes solicitar cambio si la dinámica no fluye.'),
  },
  {
    n: '04',
    color: 'brand-teal',
    gradient: marca('from-brand-teal/20 to-brand-teal/5'),
    border: 'border-brand-teal/35',
    text: 'text-brand-teal',
    title: marca('Empiezas'),
    desc: `Tu primera ${T.sesion.singular} (de unos ${NICHO.sugerido.duracionSesionMin} minutos) incluye una entrevista inicial. Después acuerdas la frecuencia (típicamente semanal) y modalidad (presencial o videollamada).`,
  },
]

export default async function ComoAgendarPage() {
  const { t } = await getT()
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_COORDINATOR || ''
  const waLink = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(t('Hola, quiero agendar una {sesion}.'))}`
    : '/contacto'

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(60% 50% at 20% 10%, color-mix(in srgb, var(--brand-teal) 7%, transparent), transparent 70%), radial-gradient(50% 40% at 80% 80%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-3xl px-4 py-14 md:py-20">
        <ScrollReveal>
          <Badge variant="teal" className="mb-3">{t('Proceso de ingreso')}</Badge>
          <h1 className="font-titulos text-3xl md:text-5xl font-bold leading-tight">
            {t('Cómo agendar tu {sesion}')}
          </h1>
          <p className="mt-4 text-brand-muted text-lg leading-relaxed max-w-xl">
            {t('Queremos que el primer paso sea fácil. Aquí te contamos cómo funciona.')}
          </p>
        </ScrollReveal>

        {/* Timeline */}
        <div className="mt-14 relative">
          {/* Vertical connector */}
          <div
            aria-hidden
            className="absolute left-[28px] top-8 bottom-8 w-px"
            style={{
              background: 'linear-gradient(180deg, color-mix(in srgb, var(--brand-teal) 50%, transparent) 0%, color-mix(in srgb, var(--brand-teal) 24%, transparent) 50%, color-mix(in srgb, var(--brand-teal) 15%, transparent) 100%)',
            }}
          />

          <div className="flex flex-col gap-8">
            {STEPS.map((step, i) => (
              <ScrollReveal key={step.n} delay={i * 90} direction={t('left')}>
                <div className="flex gap-5 items-start">
                  {/* Circle badge */}
                  <div
                    className={`relative z-10 shrink-0 w-14 h-14 rounded-2xl border bg-gradient-to-br ${step.gradient} ${step.border} flex flex-col items-center justify-center font-titulos font-extrabold ${step.text} shadow-lg`}
                  >
                    <span className="text-lg leading-none">{step.n}</span>
                  </div>

                  {/* Content card */}
                  <div
                    className={`flex-1 rounded-2xl border ${step.border} bg-brand-surface p-5 card-lift hover:bg-brand-surface-2 transition-all duration-200`}
                  >
                    <h2 className={`font-titulos text-lg font-semibold ${step.text}`}>
                      {step.title}
                    </h2>
                    <p className="mt-2 text-sm text-brand-muted leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>

        <ScrollReveal delay={380}>
          <div className="mt-12 flex flex-col sm:flex-row gap-3 items-start">
            <a href={waLink} target="_blank" rel="noopener noreferrer">
              <Button size="lg" leftIcon={<MessageCircle size={18} />} className="btn-pulse-glow">
                {t('Empezar por WhatsApp')}
              </Button>
            </a>
            <Link href="/terapeutas">
              <Button size="lg" variant="outline" rightIcon={<ArrowRight size={18} />}>
                {t('Ver {profesionales}')}
              </Button>
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </div>
  )
}
