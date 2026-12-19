/**
 * COMANDO CENTRAL: registrar un pago.
 *
 * Regla que vive aquí (y SOLO aquí): cómo se arma un renglón de `payments`.
 *   - El reparto terapeuta / organización se calcula SIEMPRE con
 *     computeShares (lib/domain/reglas-pago.ts) pasando la tarifa de la
 *     sesión del/la paciente (sessionFee). Así el umbral se evalúa contra la
 *     tarifa y no contra el monto pagado.
 *   - La semana del pago (week_label) es la semana operativa de la FECHA DE
 *     LA SESIÓN si el pago está ligado a una sesión; si no hay sesión (pago
 *     suelto o adelantado), es la semana de HOY. Siempre en hora de CDMX
 *     (ver weekLabel en lib/domain/tiempo.ts).
 *   - Si el pago llega ya verificado (p. ej. efectivo que el/la terapeuta
 *     declara al marcar la sesión como atendida), se guarda la hora de
 *     verificación.
 *
 * Quién puede llamarla: solo código de servidor (rutas de API) DESPUÉS de
 * validar permisos y que la sesión / paciente pertenecen a quien llama.
 * Esta función no revisa permisos: solo inserta.
 *
 * Llamadas actuales:
 *   - app/api/payments/route.ts                 (POST, superadmin)
 *   - app/api/approvals/[id]/route.ts           (aprobación de payment_request)
 *   - app/api/sessions/[id]/route.ts            (efectivo al marcar "atendida")
 *   - app/api/sessions/[id]/receipt/route.ts    (comprobante de transferencia)
 *   - app/api/pagos-en-linea/aviso/route.ts     (pago en línea confirmado por el proveedor)
 *
 * Si cambias esta función, revisa docs/MAPA.md para ver a quién afecta.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSystemConfig } from '@/lib/system-config'
import { computeShares } from '@/lib/domain/reglas-pago'
import { weekLabel } from '@/lib/domain/tiempo'

export type RegistrarPagoInput = {
  patient_id: string
  /** Sesión a la que corresponde el pago; null/undefined para pagos sueltos. */
  session_id?: string | null
  /** Terapeuta que dio la sesión (no necesariamente el/la terapeuta actual del/la paciente). */
  therapist_id: string
  amount: number
  payment_method: 'transfer' | 'cash'
  /**
   * Tarifa de sesión del/la paciente (patients.session_fee); se usa para el
   * umbral del reparto. Una tarifa 0 (espacio gratuito) es válida y cuenta
   * como "debajo del umbral". Solo si no se conoce (null/undefined) se
   * compara el umbral contra el monto.
   */
  sessionFee?: number | string | null
  /** Fecha programada de la sesión (scheduled_at). Define la semana del pago. */
  sessionDate?: string | Date | null
  /** Ruta del comprobante en Storage (no una URL pública). */
  receipt_url?: string | null
  verification_notes?: string | null
  /** true si el pago ya se considera verificado al registrarse. */
  verified?: boolean
}

/** Convierte la tarifa a número (0 incluido), o undefined si no se conoce. */
function tarifaValida(fee: number | string | null | undefined): number | undefined {
  if (fee === null || fee === undefined || fee === '') return undefined
  const n = Number(fee)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/**
 * Inserta un pago con su reparto y su semana calculados con las reglas
 * centrales. Devuelve `{ data, error }` igual que supabase-js, para que cada
 * ruta decida qué responder.
 */
export async function registrarPago(supabase: SupabaseClient, input: RegistrarPagoInput) {
  const config = await getSystemConfig()

  const shares = computeShares(
    input.amount,
    input.payment_method,
    config,
    tarifaValida(input.sessionFee),
  )

  // Semana del pago: la de la sesión si existe, si no la de hoy.
  const fechaSemana = input.sessionDate ? new Date(input.sessionDate) : new Date()

  const verified = input.verified === true

  return supabase
    .from('payments')
    .insert({
      patient_id: input.patient_id,
      session_id: input.session_id || null,
      therapist_id: input.therapist_id,
      amount: input.amount,
      payment_method: input.payment_method,
      therapist_share: shares.therapist_share,
      association_share: shares.association_share,
      receipt_url: input.receipt_url || null,
      verification_notes: input.verification_notes || null,
      week_label: weekLabel(fechaSemana),
      receipt_verified: verified,
      verified_at: verified ? new Date().toISOString() : null,
    })
    .select()
    .single()
}
