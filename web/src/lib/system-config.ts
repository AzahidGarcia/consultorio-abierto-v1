import { createServerClient } from '@/lib/supabase/server'

export type SystemConfig = {
  transfer_therapist_pct: number
  fee_threshold: number
  session_duration_minutes: number
  note_min_chars: number
  approval_expiry_hours: number
  cancellation_notice_hours: number
  calendar_start_hour: number
  calendar_end_hour: number
}

export const CONFIG_DEFAULTS: SystemConfig = {
  transfer_therapist_pct: 80,
  fee_threshold: 150,
  session_duration_minutes: 50,
  note_min_chars: 100,
  approval_expiry_hours: 48,
  cancellation_notice_hours: 48,
  calendar_start_hour: 8,
  calendar_end_hour: 22,
}

export async function getSystemConfig(): Promise<SystemConfig> {
  try {
    const supabase = await createServerClient()
    const { data } = await supabase.from('system_config').select('key, value')
    if (!data || data.length === 0) return { ...CONFIG_DEFAULTS }
    const config = { ...CONFIG_DEFAULTS }
    for (const row of data) {
      const k = row.key as keyof SystemConfig
      if (k in config) {
        const n = Number(row.value)
        if (!Number.isNaN(n)) (config as Record<string, unknown>)[k] = n
      }
    }
    return config
  } catch {
    return { ...CONFIG_DEFAULTS }
  }
}

// La regla de reparto vive en lib/domain/reglas-pago.ts (función pura, segura
// para el cliente). Se re-exporta aquí para no romper imports existentes.
export { computeShares } from '@/lib/domain/reglas-pago'
