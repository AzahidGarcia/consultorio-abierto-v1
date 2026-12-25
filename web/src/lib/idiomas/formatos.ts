/**
 * Fechas, horas y dinero en el idioma activo.
 *
 * El idioma solo cambia CÓMO se escribe ("5 mar 2026" o "Mar 5, 2026"). La
 * moneda (MXN) y la zona horaria (Ciudad de México) son las de la operación y
 * nunca cambian con el idioma. Las reglas de tiempo de negocio viven en
 * lib/domain/tiempo.ts, no aquí.
 *
 * No se importan directo: vienen junto con t en useT() y getT(), para que
 * nadie olvide el idioma:  const { t, formatDate } = useT()
 */
import type { Traductor } from './nucleo'

const TZ = 'America/Mexico_City'
const MONEDA = 'MXN'

export interface Formatos {
  formatMxn: (value: number) => string
  formatDate: (iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions) => string
  formatTime: (iso: string | null | undefined) => string
  formatDateTime: (iso: string | null | undefined) => string
  formatTimeOfDayMx: (utcTime: string) => string
  relativeTime: (iso: string | null | undefined) => string
}

export function crearFormatos({ locale, t }: Pick<Traductor, 'locale' | 't'>): Formatos {
  /** Formatea una fecha en hora de la Ciudad de México; "—" si no hay o no se entiende. */
  function fecha(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions): string {
    if (!iso) return '—'
    try {
      return new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts }).format(new Date(iso))
    } catch {
      return '—'
    }
  }
  const DIA = { day: '2-digit', month: 'short', year: 'numeric' } as const
  const HORA = { hour: '2-digit', minute: '2-digit' } as const

  const formatDate: Formatos['formatDate'] = (iso, opts) => fecha(iso, { ...DIA, ...opts })

  return {
    formatDate,
    formatTime: (iso) => fecha(iso, HORA),
    formatDateTime: (iso) => fecha(iso, { ...DIA, ...HORA }),

    formatMxn: (value) =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: MONEDA,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value),

    /**
     * Converts a bare UTC time string ('HH:MM:SS' from recurrence_schedules.time_of_day)
     * to the Mexico City display time. Example: '23:00:00' → '17:00'.
     */
    formatTimeOfDayMx(utcTime) {
      const [h, m] = utcTime.split(':').map(Number)
      const d = new Date()
      d.setUTCHours(h, m, 0, 0)
      return new Intl.DateTimeFormat(locale, { ...HORA, hour12: false, timeZone: TZ }).format(d)
    },

    // Depende de la hora actual: en componentes de cliente ponlo en un
    // <span suppressHydrationWarning> (el servidor y el navegador lo calculan en momentos distintos).
    relativeTime(iso) {
      if (!iso) return '—'
      const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
      if (diff < 60) return t('hace segundos')
      if (diff < 3600) return t('hace {n} min', { n: Math.floor(diff / 60) })
      if (diff < 86400) return t('hace {n} h', { n: Math.floor(diff / 3600) })
      if (diff < 604800) return t('hace {n} d', { n: Math.floor(diff / 86400) })
      return formatDate(iso)
    },
  }
}
