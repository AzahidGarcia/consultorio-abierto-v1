/**
 * COMANDO CENTRAL: reglas de reparto de un pago.
 *
 * Regla que vive aquí (y SOLO aquí):
 *   - Si la tarifa de la sesión (session_fee) es menor que `fee_threshold`,
 *     el pago completo es del/la terapeuta y la organización recibe 0.
 *   - Si la tarifa es igual o mayor al umbral, el/la terapeuta recibe
 *     `transfer_therapist_pct` % del monto y la organización el resto.
 *   - El umbral se compara contra la TARIFA de la sesión, no contra el monto
 *     pagado: un pago de $200 que cubre dos sesiones de $100 no paga reparto.
 *   - Efectivo y transferencia usan la misma fórmula; la diferencia física
 *     (el/la terapeuta ya tiene el efectivo en la mano) se refleja en el
 *     corte semanal, no aquí.
 *
 * Quién puede llamarla: cualquiera. Es una función PURA, sin imports de
 * servidor, así que sirve igual en rutas de API que en componentes de cliente
 * (por ejemplo, para mostrar un "adeudo estimado" antes de enviar un pago).
 * Los valores de configuración se leen en el servidor con getSystemConfig()
 * y se pasan como parámetro.
 *
 * Si cambias esta función, revisa docs/MAPA.md para ver a quién afecta.
 */

/** Los dos valores de configuración que necesita la regla de reparto. */
export type ConfigReparto = {
  /** Porcentaje (0-100) que recibe el/la terapeuta cuando aplica el reparto. */
  transfer_therapist_pct: number
  /** Tarifa mínima de sesión a partir de la cual aplica el reparto. */
  fee_threshold: number
}

export type Reparto = {
  therapist_share: number
  association_share: number
}

/** Redondea a centavos (2 decimales). */
function aCentavos(valor: number): number {
  return Math.round(valor * 100) / 100
}

/**
 * Calcula cuánto del pago le toca al/la terapeuta y cuánto a la organización.
 *
 * @param amount     Monto pagado.
 * @param method     'transfer' o 'cash' (hoy ambos usan la misma fórmula).
 * @param config     Porcentaje y umbral vigentes (de getSystemConfig()).
 * @param sessionFee Tarifa de la sesión del/la paciente. Pásala SIEMPRE que
 *                   la tengas; si falta, el umbral se compara contra el monto
 *                   (comportamiento anterior, solo como respaldo).
 */
export function computeShares(
  amount: number,
  method: 'transfer' | 'cash',
  config: ConfigReparto,
  sessionFee?: number,
): Reparto {
  // Nota: `method` no se usa hoy. Se conserva en la firma para que cada
  // llamada diga qué tipo de pago es; si algún día efectivo y transferencia
  // se reparten distinto, el cambio se hace aquí y en ningún otro lugar.

  const tarifaParaUmbral = sessionFee ?? amount
  if (tarifaParaUmbral < config.fee_threshold) {
    return { therapist_share: amount, association_share: 0 }
  }

  const therapist_share = aCentavos(amount * (config.transfer_therapist_pct / 100))
  const association_share = aCentavos(amount - therapist_share)
  return { therapist_share, association_share }
}

/** Porcentaje que se queda la organización cuando aplica el reparto (p. ej. 20). */
export function porcentajeOrganizacion(config: ConfigReparto): number {
  return 100 - config.transfer_therapist_pct
}
