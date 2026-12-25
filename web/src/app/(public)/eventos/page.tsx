import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { Calendar, Clock, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return {
  title: t('Próximos Eventos'),
  description: t('Actividades, talleres y eventos de {nombre}.', { nombre: siteConfig.name }),
}
}
export const dynamic = 'force-dynamic'

const DATE_FMT = new Intl.DateTimeFormat(locale, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
const TIME_FMT = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' })

const MONTH_COLORS = [
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
  'from-brand-teal/20 to-brand-teal/5 text-brand-teal border-brand-teal/30',
]

export default async function EventosPublicPage() {
  const { t, locale } = await getT()
  const supabase = await createServerClient()
  const now = new Date()

  const { data: events } = await supabase
    .from('calendar_events')
    .select('id, title, description, starts_at, ends_at')
    .eq('is_public', true)
    .gte('starts_at', now.toISOString())
    .order('starts_at', { ascending: true })
    .limit(50)

  return (
    <div className="relative min-h-screen bg-brand-bg overflow-hidden">
      {/* Ambient gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(55% 40% at 80% 0%, color-mix(in srgb, var(--brand-teal) 7%, transparent), transparent 70%), radial-gradient(45% 35% at 10% 80%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
        }}
      />

      <div className="relative max-w-3xl mx-auto px-4 py-16">
        <ScrollReveal>
          <div className="mb-14 text-center">
            <Badge variant="teal" dot className="mb-4">{siteConfig.name}</Badge>
            <h1 className="font-titulos text-4xl md:text-5xl font-bold text-brand-text mb-4">
              {t('Próximos Eventos')}
            </h1>
            <p className="text-brand-muted text-lg max-w-xl mx-auto leading-relaxed">
              {t('Actividades, talleres y eventos de {nombre}.', { nombre: siteConfig.name })}
            </p>
          </div>
        </ScrollReveal>

        {!events || events.length === 0 ? (
          <ScrollReveal>
            <div className="text-center py-20 border border-brand-border rounded-2xl bg-brand-surface/50 backdrop-blur">
              <div className="w-16 h-16 rounded-2xl bg-brand-teal/10 flex items-center justify-center mx-auto mb-5">
                <Calendar size={28} className="text-brand-teal" />
              </div>
              <p className="text-brand-text font-medium">{t('Sin eventos próximos')}</p>
              <p className="text-sm text-brand-muted mt-1">{t('Vuelve a revisar pronto.')}</p>
            </div>
          </ScrollReveal>
        ) : (
          <div className="flex flex-col gap-4">
            {events.map((ev, i) => {
              const date = new Date(ev.starts_at)
              const colorClass = MONTH_COLORS[i % MONTH_COLORS.length]
              return (
                <ScrollReveal key={ev.id} delay={i * 55} direction={t('left')}>
                  <article
                    className="group relative rounded-2xl border border-brand-border bg-brand-surface overflow-hidden card-lift hover:border-brand-teal/35"
                  >
                    {/* Left accent bar */}
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl transition-all duration-300 group-hover:w-1.5"
                      style={{ background: 'var(--brand-teal)' }}
                    />

                    <div className="flex gap-4 p-5 pl-6">
                      {/* Date badge */}
                      <div
                        className={`shrink-0 flex flex-col items-center justify-center w-16 h-16 rounded-xl border bg-gradient-to-b font-titulos font-bold ${colorClass}`}
                      >
                        <span className="text-2xl leading-none">{date.getDate()}</span>
                        <span className="text-xs uppercase tracking-wide mt-0.5">
                          {date.toLocaleDateString(locale, { month: 'short' })}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h2 className="font-titulos text-xl font-semibold text-brand-text leading-tight">
                          {ev.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-brand-muted">
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            <span className="capitalize">
                              {DATE_FMT.format(date)} · {TIME_FMT.format(date)}
                              {ev.ends_at && ` – ${TIME_FMT.format(new Date(ev.ends_at))}`}
                            </span>
                          </span>
                        </div>

                        {ev.description && (
                          <p className="text-brand-muted mt-3 text-sm leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
