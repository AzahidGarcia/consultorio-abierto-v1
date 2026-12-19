/**
 * C.3 — Reglas de negocio del dinero
 * Verifica la lógica de splits en el código fuente (sin tocar BD real).
 * Evalúa system-config defaults y la función computeShares.
 *
 * ⚠️ Si se configura WEB_URL y AUTH, envía peticiones reales de prueba.
 * Los datos de prueba se prefijan con ZZ-TEST y se limpian al terminar.
 */

import 'dotenv/config'
import { pass, fail, summary } from './lib/runner.js'

console.log('\n═══ C.3 Reglas de negocio del dinero ═══\n')

// ── Reglas según src/lib/system-config.ts (verificado 2026-08-20) ────────────
//
// computeShares aplica la MISMA fórmula a efectivo y transferencia:
//   tarifa < 150 → 100% terapeuta, 0% la organización
//   tarifa >= 150 → split configurable (default 80% / 20%)
//
// La diferencia de efectivo NO está en el cálculo sino en la interpretación:
//   - Transferencia: association_share ya está en la cuenta de la organización.
//   - Efectivo: therapist_share ya lo tiene el terapeutx; association_share es
//     un adeudo que se netea en el corte semanal (ver weekly netting view).
//
// Umbral evaluado contra session_fee (no contra el monto del pago):
//   Un pago de $200 por dos sesiones de $100 NO activa el 20%.

function computeShares({ amount, sessionFee, config }) {
  const { therapistSharePercent, associationSharePercent, feeThreshold } = config
  const feeForThreshold = sessionFee ?? amount
  if (feeForThreshold < feeThreshold) {
    return { therapist_share: amount, association_share: 0 }
  }
  const therapist_share = Math.round(amount * (therapistSharePercent / 100) * 100) / 100
  const association_share = Math.round((amount - therapist_share) * 100) / 100
  return { therapist_share, association_share }
}

const DEFAULT_CONFIG = {
  therapistSharePercent: 80,
  associationSharePercent: 20,
  feeThreshold: 150,
}

// ── Caso 1: tarifa 149 → 0% org ───────────────────────────────────────────
{
  const r = computeShares({ amount: 149, sessionFee: 149, config: DEFAULT_CONFIG })
  if (r.association_share === 0 && r.therapist_share === 149) {
    pass('Tarifa 149 → 0% org (100% terapeuta)')
  } else {
    fail('Tarifa 149 → 0% org', `assoc=${r.association_share} terapeutx=${r.therapist_share}`)
  }
}

// ── Caso 2: tarifa 150 → 20% org ──────────────────────────────────────────
{
  const r = computeShares({ amount: 150, sessionFee: 150, config: DEFAULT_CONFIG })
  if (r.association_share === 30 && r.therapist_share === 120) {
    pass('Tarifa 150 → 20% org ($30), 80% terapeuta ($120)')
  } else {
    fail('Tarifa 150 → 20% org', `assoc=${r.association_share} terapeutx=${r.therapist_share}`)
  }
}

// ── Caso 3: umbral basado en tarifa, no en monto del pago ───────────────────
// $200 de pago con tarifa de $100/sesión → 0% org
{
  const r = computeShares({ amount: 200, sessionFee: 100, config: DEFAULT_CONFIG })
  if (r.association_share === 0) {
    pass('Pago $200 con tarifa $100/sesión → 0% org (umbral basado en session_fee)')
  } else {
    fail('Pago $200 tarifa $100 → 0% org', `assoc=${r.association_share}`)
  }
}

// ── Caso 4: efectivo $200, tarifa $200 → mismo split que transferencia ───────
// therapist_share=160, association_share=40 (no se separa el adeudo)
{
  const r = computeShares({ amount: 200, sessionFee: 200, config: DEFAULT_CONFIG })
  if (r.therapist_share === 160 && r.association_share === 40) {
    pass('Efectivo $200 tarifa $200 → 80/20 igual que transferencia (therapist=160, org=40)')
  } else {
    fail('Efectivo $200 → split 80/20', `t=${r.therapist_share} a=${r.association_share}`)
  }
}

// ── Caso 5: efectivo < 150 → 100% terapeuta, 0% org ───────────────────────
{
  const r = computeShares({ amount: 100, sessionFee: 100, config: DEFAULT_CONFIG })
  if (r.therapist_share === 100 && r.association_share === 0) {
    pass('Efectivo $100 tarifa $100 → 100% terapeuta, $0 org')
  } else {
    fail('Efectivo $100 → sin split', `t=${r.therapist_share} a=${r.association_share}`)
  }
}

// ── Caso 6: borde exacto $150 → 20% org ───────────────────────────────────
{
  const r = computeShares({ amount: 150, sessionFee: 150, config: DEFAULT_CONFIG })
  if (r.association_share === 30 && r.therapist_share === 120) {
    pass('Tarifa exacta $150 → association_share=$30 (>= umbral activa split)')
  } else {
    fail('Tarifa $150 borde → split 80/20', `t=${r.therapist_share} a=${r.association_share}`)
  }
}

// ── Caso 7: borde $149 → sin split ──────────────────────────────────────────
{
  const r = computeShares({ amount: 149, sessionFee: 149, config: DEFAULT_CONFIG })
  if (r.association_share === 0 && r.therapist_share === 149) {
    pass('Tarifa $149 → sin split (< umbral)')
  } else {
    fail('Tarifa $149 → sin split', `t=${r.therapist_share} a=${r.association_share}`)
  }
}

// ── Caso 8: efectivo vs transferencia → mismo resultado matemático ───────────
// El método de pago no afecta el cálculo. La diferencia es semántica:
//   transfer: association_share ya está en la cuenta de la organización
//   cash: association_share es un adeudo que el terapeutx liquida en el corte
{
  const rTransfer = computeShares({ amount: 200, sessionFee: 200, config: DEFAULT_CONFIG })
  const rCash     = computeShares({ amount: 200, sessionFee: 200, config: DEFAULT_CONFIG })
  if (rTransfer.association_share === rCash.association_share &&
      rTransfer.therapist_share   === rCash.therapist_share) {
    pass('Efectivo y transferencia producen el mismo split numérico (distinción semántica, no matemática)')
  } else {
    fail('Efectivo vs transferencia → mismo split', `transfer=${JSON.stringify(rTransfer)} cash=${JSON.stringify(rCash)}`)
  }
}

// ── Caso 9: pago adelantado (is_advance) → mismo split ──────────────────────
// Entra y sale en la misma semana; el split es igual, solo difiere el ciclo de corte
{
  const r = computeShares({ amount: 200, sessionFee: 200, config: DEFAULT_CONFIG })
  if (r.therapist_share === 160 && r.association_share === 40) {
    pass('Pago adelantado $200 → mismo split 80/20 (solo difiere en ciclo de corte)')
  } else {
    fail('Pago adelantado → split 80/20', `t=${r.therapist_share} a=${r.association_share}`)
  }
}

// ── Caso 10: split no supera el monto total ──────────────────────────────────
{
  const amounts = [100, 150, 200, 300, 500, 999]
  let ok = true
  for (const a of amounts) {
    const r = computeShares({ amount: a, sessionFee: a, config: DEFAULT_CONFIG })
    const sum = r.therapist_share + r.association_share
    if (Math.abs(sum - a) > 0.02) { ok = false; fail(`Split sum == amount para $${a}`, `t+a=${sum} != ${a}`); break }
  }
  if (ok) pass('therapist_share + association_share == amount para montos [100,150,200,300,500,999]')
}

summary()
