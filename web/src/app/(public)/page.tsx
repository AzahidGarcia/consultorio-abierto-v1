import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  Heart,
  Brain,
  CloudRain,
  ShieldCheck,
  Sparkles,
  Users as UsersIcon,
  ArrowRight,
  MessageCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { siteConfig } from '@/config/site'
import { NICHO } from '@/config/nichos'
import { leerApariencia } from '@/lib/apariencia'
import type { SeccionId } from '@/config/apariencia'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

// Íconos y colores de las tarjetas de servicios. Los textos salen del
// preset del nicho (src/config/nichos.ts, campo sitio.servicios).
// Todos usan el color de acento del tema, para que la página se vea sobria.
const ANILLO = 'bg-brand-teal/10 border border-brand-teal/20'
const SERVICE_STYLES = [
  { icon: Heart, color: 'text-brand-teal', ring: ANILLO },
  { icon: CloudRain, color: 'text-brand-teal', ring: ANILLO },
  { icon: Brain, color: 'text-brand-teal', ring: ANILLO },
  { icon: ShieldCheck, color: 'text-brand-teal', ring: ANILLO },
  { icon: Sparkles, color: 'text-brand-teal', ring: ANILLO },
  { icon: UsersIcon, color: 'text-brand-teal', ring: ANILLO },
]

// Hasta 6 servicios; cada uno toma el ícono y color de su posición.
const SERVICES = NICHO.sitio.servicios.slice(0, SERVICE_STYLES.length).map((servicio, i) => ({
  ...SERVICE_STYLES[i],
  title: servicio.titulo,
  desc: servicio.desc,
}))

const STEPS = [
  {
    n: '01',
    badgeClass: 'step-badge-1',
    title: marca('Escríbenos por WhatsApp'),
    desc: marca('Cuéntanos qué buscas. Te responde nuestra coordinación, no un bot.'),
  },
  {
    n: '02',
    badgeClass: 'step-badge-2',
    title: marca('Conoce tu cuota'),
    desc: marca('Definimos una cuota que se ajuste a tu situación.'),
  },
  {
    n: '03',
    badgeClass: 'step-badge-3',
    title: marca('Empieza'),
    desc: marca('Te asignamos {profesional} y agendamos tu primera {sesion}.'),
  },
]

// Cifras de ejemplo: reemplázalas por las de tu organización.
const IMPACT = [
  { n: '+500', label: marca('{sesiones} brindadas este año'), color: 'text-brand-teal' },
  { n: '10', label: marca('personas con cuota gratuita activa'), color: 'text-brand-teal' },
  { n: '4', label: marca('{profesionales} en colaboración'), color: 'text-brand-teal' },
]

export default async function LandingPage() {
  const { t } = await getT()
  // Orden y visibilidad de las secciones: Panel → Apariencia → Secciones de inicio.
  const apariencia = await leerApariencia()
  const whatsapp = siteConfig.whatsappCoordinator
  const waLink = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(t('Hola, me gustaría agendar una {sesion} en {nombre}.', { nombre: siteConfig.name }))}`
    : '/contacto'

  const hero = (
      <section className="relative overflow-hidden">
        <div aria-hidden className="hero-blob hero-blob-1" />
        <div aria-hidden className="hero-blob hero-blob-2" />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-16 md:grid-cols-[1.25fr_1fr] md:items-center md:pt-24 md:pb-24">
          <div>
            <Badge variant="teal" dot className="mb-6">
              {t(NICHO.sitio.etiqueta)} · {siteConfig.location}
            </Badge>

            <h1 className="font-titulos text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.1] tracking-tight">
              {t(NICHO.sitio.heroTitulo)}{' '}
              <span className="texto-destacado">{t(NICHO.sitio.heroResaltado)}</span>{' '}
              {t(NICHO.sitio.heroCierre)}
            </h1>

            <p className="mt-6 text-lg text-brand-muted max-w-xl leading-relaxed">
              {t(NICHO.sitio.heroTexto)}
            </p>

            <div className="mt-10 flex flex-col sm:flex-row gap-3">
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <Button size="lg" leftIcon={<MessageCircle size={18} />} className="btn-pulse-glow">
                  {t('Agendar por WhatsApp')}
                </Button>
              </a>
              <Link href="/terapeutas">
                <Button size="lg" variant="outline" rightIcon={<ArrowRight size={18} />}>
                  {t('Conocer {profesionales}')}
                </Button>
              </Link>
            </div>
          </div>

          {/* Tarjeta de confianza: los tres puntos de la misión */}
          <div className="rounded-tema border border-brand-border bg-brand-surface p-6 md:p-8 shadow-[0_20px_50px_color-mix(in_srgb,var(--brand-text)_8%,transparent)]">
            <p className="text-xs font-medium uppercase tracking-wider text-brand-muted">{t('Lo que puedes esperar')}</p>
            <ul className="mt-5 flex flex-col gap-5">
              {NICHO.sitio.misionPuntos.map((punto, i) => {
                const Icono = [ShieldCheck, Heart, UsersIcon][i % 3]
                return (
                  <li key={punto} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-tema bg-brand-teal/10 text-brand-teal">
                      <Icono size={18} />
                    </span>
                    <span className="pt-1.5 text-sm leading-relaxed text-brand-text">{punto}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
        <div className="h-px bg-brand-border w-full" aria-hidden />
      </section>
  )

  const mision = (
      <section className="mx-auto max-w-6xl px-4 py-12 md:py-20 grid gap-10 md:grid-cols-2 items-center">
        <ScrollReveal>
          <div>
            <h2 className="font-titulos text-3xl md:text-4xl font-bold leading-tight">
              {t(NICHO.sitio.misionTitulo)}
            </h2>
            <p className="mt-4 text-brand-muted leading-relaxed">
              {t(NICHO.sitio.misionTexto)}
            </p>
            <ul className="mt-6 flex flex-col gap-3 text-sm">
              {NICHO.sitio.misionPuntos.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-brand-teal/15 flex items-center justify-center">
                    <Sparkles size={12} className="text-brand-teal" />
                  </span>
                  <span className="text-brand-text">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={120}>
          <Card className="overflow-hidden glass-card card-lift hover:border-brand-teal/40">
            <div className="h-1 barra-acento w-full" aria-hidden />
            <CardContent className="p-8">
              <h3 className="font-titulos text-xl font-semibold mb-2">
                {t('Cuotas accesibles')}
              </h3>
              <p className="text-sm text-brand-muted leading-relaxed">
                {t('Ajustamos la cuota de tu {sesion} según tu situación económica. Contamos también con un número limitado de lugares')}{' '}
                <Trans texto={t('<1>gratuitos</1> destinados a personas en mayor vulnerabilidad.')} partes={[<strong className="text-brand-text" />]} />
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-tema border border-brand-teal/25 bg-brand-teal/8 py-5">
                  <p className="font-titulos text-2xl font-bold text-brand-teal">$200</p>
                  <p className="text-xs text-brand-muted mt-1">{t('cuota base')}</p>
                </div>
                <div className="rounded-tema border border-brand-border bg-brand-surface-2 py-5">
                  <p className="font-titulos text-2xl font-bold text-brand-text">$500</p>
                  <p className="text-xs text-brand-muted mt-1">{t('solidaria')}</p>
                </div>
                <div className="rounded-tema border border-brand-border bg-brand-surface-2 py-5">
                  <p className="font-titulos text-2xl font-bold text-brand-text">$0</p>
                  <p className="text-xs text-brand-muted mt-1">{t('becados')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </ScrollReveal>
      </section>
  )

  const servicios = (
      <section className="relative mx-auto max-w-6xl px-4 py-12 md:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              'radial-gradient(50% 60% at 80% 50%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
          }}
        />

        <ScrollReveal>
          <div className="mb-10">
            <Badge variant="teal" className="mb-3">{t('Servicios')}</Badge>
            <h2 className="font-titulos text-3xl md:text-4xl font-bold">
              {t('Áreas de atención')}
            </h2>
            <p className="mt-2 text-brand-muted max-w-2xl">
              {t('Estas son algunas de las áreas donde podemos acompañarte.')}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => {
            const Icon = s.icon
            return (
              <ScrollReveal key={s.title} delay={i * 70}>
                <Card className="group card-lift h-full hover:border-brand-teal/40 hover:bg-brand-surface-2">
                  <CardContent className="p-6">
                    <div
                      className={`mb-4 inline-flex rounded-tema p-2.5 transition-transform duration-200 group-hover:scale-110 ${s.ring}`}
                    >
                      <Icon className={s.color} size={22} />
                    </div>
                    <h3 className="font-titulos text-lg font-semibold">{s.title}</h3>
                    <p className="mt-1.5 text-sm text-brand-muted leading-relaxed">
                      {s.desc}
                    </p>
                  </CardContent>
                </Card>
              </ScrollReveal>
            )
          })}
        </div>
      </section>
  )

  const pasos = (
      <section
        id="agendar"
        className="relative mx-auto max-w-6xl px-4 py-12 md:py-16"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              'radial-gradient(55% 50% at 10% 50%, color-mix(in srgb, var(--brand-teal) 6%, transparent), transparent 70%)',
          }}
        />

        <ScrollReveal>
          <Badge variant="teal" className="mb-3">{t('Cómo agendar')}</Badge>
          <h2 className="font-titulos text-3xl md:text-4xl font-bold">
            {t('Tres pasos para empezar.')}
          </h2>
        </ScrollReveal>

        <div className="mt-8 grid gap-4 md:grid-cols-3 relative">
          {/* connector line desktop */}
          <div
            aria-hidden
            className="hidden md:block absolute top-5 left-[calc(33%+1.5rem)] right-[calc(33%+1.5rem)] h-px bg-brand-border"
          />
          {STEPS.map((step, i) => (
            <ScrollReveal key={step.n} delay={i * 100}>
              <Card className="card-lift h-full hover:border-brand-teal/30 hover:bg-brand-surface-2">
                <CardContent className="p-6">
                  <span className={`step-badge ${step.badgeClass}`}>
                    {step.n}
                  </span>
                  <h3 className="mt-4 font-titulos text-lg font-semibold">
                    {t(step.title)}
                  </h3>
                  <p className="mt-1.5 text-sm text-brand-muted leading-relaxed">
                    {t(step.desc)}
                  </p>
                </CardContent>
              </Card>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={200}>
          <div className="mt-8">
            <a href={waLink} target="_blank" rel="noopener noreferrer">
              <Button
                leftIcon={<MessageCircle size={18} />}
                size="lg"
                className="btn-glow-teal"
              >
                {t('Escríbenos ahora')}
              </Button>
            </a>
          </div>
        </ScrollReveal>
      </section>
  )

  // Donativos: solo si están encendidos (src/config/site.ts).
  const donantes = siteConfig.donations.enabled ? (
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="relative rounded-tema overflow-hidden border border-brand-border bg-brand-surface/60 backdrop-blur p-8 md:p-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'radial-gradient(65% 80% at 100% 0%, color-mix(in srgb, var(--brand-teal) 8%, transparent), transparent 70%), radial-gradient(55% 60% at 0% 100%, color-mix(in srgb, var(--brand-teal) 7%, transparent), transparent 70%)',
              }}
            />
            <div className="relative">
              <Badge variant="teal" dot className="mb-3">
                {t('Para donantes')}
              </Badge>
              <h2 className="font-titulos text-3xl md:text-4xl font-bold">
                {t('Tu aporte sostiene lugares gratuitos.')}
              </h2>
              <p className="mt-3 text-brand-muted max-w-2xl leading-relaxed">
                {t('Con tu contribución sostenemos lugares con cuota gratuita de {servicio} para quienes hoy no pueden pagarla.')}
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {IMPACT.map((kpi) => (
                  <div
                    key={t(kpi.label)}
                    className="rounded-tema border border-brand-border/60 bg-brand-bg/70 p-5 text-center card-lift hover:border-brand-teal/30"
                  >
                    <p className={`font-titulos text-4xl font-semibold leading-none ${kpi.color}`}>
                      {kpi.n}
                    </p>
                    <p className="mt-2 text-sm text-brand-muted">{t(kpi.label)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8">
                <Link href="/donantes">
                  <Button variant="outline" rightIcon={<ArrowRight size={18} />}>
                    {t('Quiero donar')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>
  ) : null

  const SECCIONES: Record<SeccionId, ReactNode> = { hero, mision, servicios, pasos, donantes }

  return (
    <div>
      {apariencia.inicio
        .filter((s) => s.visible)
        .map((s) => (
          <div key={s.id} data-seccion={s.id}>
            {SECCIONES[s.id]}
          </div>
        ))}
    </div>
  )
}
