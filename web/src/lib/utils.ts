import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function initials(name: string | null | undefined): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatMxn(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)
}

const TZ = 'America/Mexico_City'

export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: TZ,
      ...opts,
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: TZ,
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: TZ,
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

/**
 * Converts a bare UTC time string ('HH:MM:SS' from recurrence_schedules.time_of_day)
 * to the Mexico City display time. Example: '23:00:00' → '17:00'.
 */
export function formatTimeOfDayMx(utcTime: string): string {
  const [h, m] = utcTime.split(':').map(Number)
  const d = new Date()
  d.setUTCHours(h, m, 0, 0)
  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TZ,
  }).format(d)
}

// Depende de la hora actual: en componentes de cliente ponlo en un
// <span suppressHydrationWarning> (el servidor y el navegador lo calculan en momentos distintos).
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diff = Math.floor((now - then) / 1000)
  if (diff < 60) return 'hace segundos'
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`
  if (diff < 604800) return `hace ${Math.floor(diff / 86400)} d`
  return formatDate(iso)
}

// Las reglas de tiempo de negocio (inicio del día, lunes de la semana,
// etiqueta de semana operativa) viven en lib/domain/tiempo.ts.
// Se re-exportan aquí con sus nombres originales para no romper imports.
export {
  inicioDelDiaCDMX as startOfDayCDMX,
  lunesDeLaSemanaCDMX as startOfWeekCDMX,
  weekLabel,
} from '@/lib/domain/tiempo'
