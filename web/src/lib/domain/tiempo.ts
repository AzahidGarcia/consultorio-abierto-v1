/**
 * COMANDO CENTRAL: tiempo de negocio (zona America/Mexico_City).
 *
 * Regla que vive aquí (y SOLO aquí):
 *   - Todo "día", "semana" y "día de la semana" del negocio se mide en hora
 *     de la Ciudad de México, nunca en UTC ni en la hora del servidor o del
 *     navegador. Una sesión a las 19:00 CDMX es la 01:00 UTC del día
 *     siguiente: con getUTCDay() caería en el día equivocado.
 *   - La semana empieza en LUNES. La semana operativa es lunes a sábado.
 *   - Etiqueta de semana operativa (weekLabel): semana ISO de la fecha en
 *     CDMX; el domingo cuenta como parte de la semana SIGUIENTE.
 *
 * Quién puede llamarla: cualquiera. No tiene imports de servidor ni
 * dependencias externas (solo Intl), así que funciona en rutas de API,
 * páginas de servidor y componentes de cliente.
 *
 * Formato de fechas "YYYY-MM-DD": se les llama `fecha` y siempre representan
 * un día del calendario de CDMX.
 *
 * Si cambias esta función, revisa docs/MAPA.md para ver a quién afecta.
 */
import { BUSINESS_TIMEZONE, businessDayBounds, dayOfWeek } from '@/lib/availability'

// Helpers de fechas "YYYY-MM-DD" que ya existían en lib/availability.ts.
// Se re-exportan para que todo lo relacionado con tiempo se importe de aquí.
export { BUSINESS_TIMEZONE, BUSINESS_UTC_OFFSET, businessDayBounds, dayOfWeek } from '@/lib/availability'

const MS_POR_DIA = 24 * 60 * 60 * 1000

// 'sv-SE' formatea como "2026-01-05", que es justo el formato YYYY-MM-DD.
const formatoFecha = new Intl.DateTimeFormat('sv-SE', {
  timeZone: BUSINESS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Fecha del calendario de CDMX ("YYYY-MM-DD") en la que cae un instante. */
export function fechaCDMX(date: Date = new Date()): string {
  return formatoFecha.format(date)
}

/** Suma (o resta, con número negativo) días a una fecha "YYYY-MM-DD". */
export function sumarDiasAFecha(fecha: string, dias: number): string {
  // Se trabaja a mediodía UTC para que ningún cambio de hora mueva el día.
  const d = new Date(`${fecha}T12:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** Lunes ("YYYY-MM-DD") de la semana a la que pertenece una fecha "YYYY-MM-DD". */
export function lunesDeLaFecha(fecha: string): string {
  const dia = dayOfWeek(fecha) // 0 = domingo
  const diasDesdeLunes = (dia + 6) % 7
  return sumarDiasAFecha(fecha, -diasDesdeLunes)
}

/** Día de la semana en CDMX de un instante (0 = domingo … 6 = sábado). */
export function diaDeLaSemanaCDMX(date: Date = new Date()): number {
  return dayOfWeek(fechaCDMX(date))
}

/** Medianoche (00:00 CDMX) del día en que cae `date`, como instante UTC. */
export function inicioDelDiaCDMX(date: Date = new Date()): Date {
  return businessDayBounds(fechaCDMX(date)).start
}

/** Lunes a las 00:00 CDMX de la semana en que cae `date`, como instante UTC. */
export function lunesDeLaSemanaCDMX(date: Date = new Date()): Date {
  return businessDayBounds(lunesDeLaFecha(fechaCDMX(date))).start
}

/** Lunes ("YYYY-MM-DD") de la semana actual (o de `date`) en CDMX. */
export function lunesDeHoyCDMX(date: Date = new Date()): string {
  return lunesDeLaFecha(fechaCDMX(date))
}

/** Año y número de semana ISO (lunes a domingo) de una fecha "YYYY-MM-DD". */
export function semanaISO(fecha: string): { anio: number; semana: number } {
  // Algoritmo ISO 8601: la semana pertenece al año de su jueves.
  const d = new Date(`${fecha}T00:00:00.000Z`)
  const diaIso = d.getUTCDay() || 7 // 1 = lunes … 7 = domingo
  d.setUTCDate(d.getUTCDate() + 4 - diaIso) // jueves de esa semana
  const inicioAnio = Date.UTC(d.getUTCFullYear(), 0, 1)
  const semana = Math.ceil(((d.getTime() - inicioAnio) / MS_POR_DIA + 1) / 7)
  return { anio: d.getUTCFullYear(), semana }
}

/**
 * Etiqueta de la semana operativa ("2026-W03") a la que pertenece un instante.
 * Se usa como `week_label` de los pagos y para filtrar el corte semanal.
 * La semana operativa es lunes a sábado; el domingo cuenta como la semana siguiente.
 */
export function weekLabel(date: Date = new Date()): string {
  let fecha = fechaCDMX(date)
  if (dayOfWeek(fecha) === 0) fecha = sumarDiasAFecha(fecha, 1)
  const { anio, semana } = semanaISO(fecha)
  return `${anio}-W${String(semana).padStart(2, '0')}`
}

// 'en-US' con hour12:false da la hora como "0".."23" (en algunos motores "24" a medianoche).
const formatoHora = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIMEZONE, hour: 'numeric', hour12: false })

/**
 * Hora (0-23) de CDMX en la que cae un instante.
 * Úsala en vez de date.getHours(): getHours() usa la zona del equipo, y el
 * servidor (UTC) y el navegador darían horas distintas.
 */
export function horaCDMX(date: Date): number {
  return Number(formatoHora.format(date)) % 24
}
