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

// Fechas, horas y dinero dependen del idioma: vienen de useT() o getT()
// (src/lib/idiomas/formatos.ts), no de aquí.

// Las reglas de tiempo de negocio (inicio del día, lunes de la semana,
// etiqueta de semana operativa) viven en lib/domain/tiempo.ts.
// Se re-exportan aquí con sus nombres originales para no romper imports.
export {
  inicioDelDiaCDMX as startOfDayCDMX,
  lunesDeLaSemanaCDMX as startOfWeekCDMX,
  weekLabel,
} from '@/lib/domain/tiempo'
