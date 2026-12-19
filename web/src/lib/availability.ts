/**
 * Utilidades de horario para el cálculo de disponibilidad.
 *
 * El negocio opera en America/Mexico_City. Desde octubre de 2022 México no
 * usa horario de verano, así que la zona es UTC-6 fijo (igual que
 * CDMX_OFFSET_MS en lib/utils.ts). Todo se calcula en MINUTOS DESDE LA
 * MEDIANOCHE LOCAL de la fecha pedida, para que "10:00" signifique las
 * 10:00 en CDMX y no las 10:00 UTC.
 */
import type { SystemConfig } from './system-config'

export const BUSINESS_TIMEZONE = 'America/Mexico_City'
export const BUSINESS_UTC_OFFSET = '-06:00'
const OFFSET_MS = 6 * 60 * 60 * 1000

/** Separación entre inicios de bloque, en minutos. */
export const SLOT_STEP = 30

/** Inicio y fin (exclusivo) del día local `date` (YYYY-MM-DD) como instantes UTC. */
export function businessDayBounds(date: string): { start: Date; end: Date } {
  const start = new Date(new Date(`${date}T00:00:00.000Z`).getTime() + OFFSET_MS)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  return { start, end }
}

/** Minutos desde la medianoche local del día (puede ser < 0 o > 1440). */
export function minutesSince(dayStart: Date, instant: string | Date): number {
  return Math.round((new Date(instant).getTime() - dayStart.getTime()) / 60_000)
}

/** Día de la semana de una fecha YYYY-MM-DD (0 = domingo), sin depender de la zona del servidor. */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00.000Z`).getUTCDay()
}

/** Etiqueta "HH:MM" de un minuto del día. */
export function slotLabel(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0')
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** Instante ISO con desplazamiento explícito, p. ej. "2026-01-05T10:00:00-06:00". */
export function slotIso(date: string, minutes: number): string {
  return `${date}T${slotLabel(minutes)}:00${BUSINESS_UTC_OFFSET}`
}

/**
 * Rango de bloques a ofrecer según la configuración del sistema
 * (calendar_start_hour / calendar_end_hour, editables en /admin/configuracion).
 * La última cita debe terminar a más tardar a la hora de cierre.
 */
export function businessHours(
  config: Pick<SystemConfig, 'calendar_start_hour' | 'calendar_end_hour'>,
  duration: number,
): { firstSlot: number; lastSlot: number } {
  const startHour = Math.min(Math.max(config.calendar_start_hour, 0), 23)
  // calendar_end_hour admite valores > 24 para la vista; aquí se limita al día
  const endHour = Math.min(Math.max(config.calendar_end_hour, startHour + 1), 24)
  return { firstSlot: startHour * 60, lastSlot: endHour * 60 - duration }
}
