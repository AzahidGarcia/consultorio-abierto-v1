// ============================================================
// Verificar que un aviso de pago viene de verdad
// de Stripe o de Mercado Pago (y no de alguien que finge serlo).
//
// SOLO SERVIDOR: usa node:crypto. No lo importes en componentes de cliente.
//
// Regla que vive aquí:
//   * Stripe firma cada aviso (webhook) en la cabecera Stripe-Signature:
//       t=<segundos>,v1=<firma hex>[,v1=...][,v0=...]
//     La firma es HMAC-SHA256 de `${t}.${cuerpoCrudo}` con el secreto del
//     webhook (whsec_...). Se compara en tiempo constante, se acepta si
//     cualquier v1 coincide y se rechaza si t está a más de 300 s de ahora.
//     Doc seguida: https://docs.stripe.com/webhooks (sección "Verify webhook
//     signatures manually"), consultada el 2026-12-18.
//   * Mercado Pago firma en la cabecera x-signature: ts=<...>,v1=<firma hex>.
//     La firma es HMAC-SHA256 (hex) del "manifest"
//       id:<data.id>;request-id:<x-request-id>;ts:<ts>;
//     donde se omite cada par cuyo valor no venga en el aviso.
//     Doc seguida: https://www.mercadopago.com.mx/developers/en/docs/checkout-api-orders/optional-notifications
//     consultada el 2026-12-18.
//
// Estas funciones son puras (no llaman a internet) y tienen pruebas en
// web/tests/firmas-pago.test.ts con secretos y cuerpos inventados.
// Si cambias esto, revisa docs/MAPA.md para ver a quién afecta.
// ============================================================

import { createHmac, timingSafeEqual } from 'node:crypto'

// Error para "la firma del aviso no es válida": la ruta del aviso responde 400.
// (Cualquier otro error responde 500 para que el proveedor reintente.)
export class FirmaInvalidaError extends Error {
  constructor(motivo: string) {
    super(`Firma inválida: ${motivo}`)
    this.name = 'FirmaInvalidaError'
  }
}

// HMAC-SHA256 en hexadecimal
export function hmacSha256Hex(secreto: string, mensaje: string): string {
  return createHmac('sha256', secreto).update(mensaje, 'utf8').digest('hex')
}

// Compara dos textos en tiempo constante (no revela cuántos caracteres coinciden).
export function igualesSeguro(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

// Separa "a=1,b=2,b=3" en una lista de pares [clave, valor].
// Las entradas sin "=" se ignoran.
function pares(cabecera: string): [string, string][] {
  const lista: [string, string][] = []
  for (const parte of cabecera.split(',')) {
    const i = parte.indexOf('=')
    if (i <= 0) continue
    lista.push([parte.slice(0, i).trim(), parte.slice(i + 1).trim()])
  }
  return lista
}

// ── Stripe ───────────────────────────────────────────────────

export const TOLERANCIA_STRIPE_SEGUNDOS = 300

export type ResultadoFirma = { ok: true } | { ok: false; motivo: string }

export function verificarFirmaStripe(params: {
  cuerpoCrudo: string
  cabecera: string | null | undefined
  secreto: string
  ahoraSegundos?: number            // para pruebas; por defecto la hora actual
  toleranciaSegundos?: number       // por defecto 300
}): ResultadoFirma {
  const { cuerpoCrudo, cabecera, secreto } = params
  if (!secreto) return { ok: false, motivo: 'falta el secreto del webhook' }
  if (!cabecera) return { ok: false, motivo: 'falta la cabecera Stripe-Signature' }

  // Solo nos importan t y v1 (v0 y los datos de depuración se ignoran a propósito)
  let t: string | null = null
  const firmas: string[] = []
  for (const [clave, valor] of pares(cabecera)) {
    if (clave === 't') t = valor
    else if (clave === 'v1') firmas.push(valor)
  }
  if (!t || !/^\d+$/.test(t)) return { ok: false, motivo: 'cabecera sin marca de tiempo válida' }
  if (firmas.length === 0) return { ok: false, motivo: 'cabecera sin firma v1' }

  const esperada = hmacSha256Hex(secreto, `${t}.${cuerpoCrudo}`)
  if (!firmas.some(f => igualesSeguro(f, esperada))) return { ok: false, motivo: 'la firma no coincide' }

  // La firma es buena: ahora revisamos que no sea un aviso viejo repetido
  const ahora = params.ahoraSegundos ?? Math.floor(Date.now() / 1000)
  const tolerancia = params.toleranciaSegundos ?? TOLERANCIA_STRIPE_SEGUNDOS
  if (Math.abs(ahora - Number(t)) > tolerancia) return { ok: false, motivo: 'aviso fuera de tiempo' }

  return { ok: true }
}

// Arma una cabecera Stripe-Signature válida. Solo para pruebas.
export function firmarComoStripe(cuerpoCrudo: string, secreto: string, tSegundos: number): string {
  return `t=${tSegundos},v1=${hmacSha256Hex(secreto, `${tSegundos}.${cuerpoCrudo}`)}`
}

// ── Mercado Pago ─────────────────────────────────────────────

// id:<dataId>;request-id:<requestId>;ts:<ts>;  (omite los pares vacíos)
export function manifiestoMercadoPago(dataId: string | null | undefined, requestId: string | null | undefined, ts: string | null | undefined): string {
  let manifiesto = ''
  if (dataId) manifiesto += `id:${dataId};`
  if (requestId) manifiesto += `request-id:${requestId};`
  if (ts) manifiesto += `ts:${ts};`
  return manifiesto
}

export function verificarFirmaMercadoPago(params: {
  dataId: string | null | undefined        // data.id del aviso (query string)
  requestId: string | null | undefined     // cabecera x-request-id
  cabecera: string | null | undefined      // cabecera x-signature
  secreto: string
}): ResultadoFirma {
  if (!params.secreto) return { ok: false, motivo: 'falta el secreto del webhook' }
  if (!params.cabecera) return { ok: false, motivo: 'falta la cabecera x-signature' }

  let ts: string | null = null
  let v1: string | null = null
  for (const [clave, valor] of pares(params.cabecera)) {
    if (clave === 'ts') ts = valor
    else if (clave === 'v1') v1 = valor
  }
  if (!ts || !v1) return { ok: false, motivo: 'cabecera x-signature incompleta' }

  const esperada = hmacSha256Hex(params.secreto, manifiestoMercadoPago(params.dataId, params.requestId, ts))
  return igualesSeguro(v1, esperada) ? { ok: true } : { ok: false, motivo: 'la firma no coincide' }
}

// Arma una cabecera x-signature válida. Solo para pruebas.
export function firmarComoMercadoPago(dataId: string, requestId: string, ts: string, secreto: string): string {
  return `ts=${ts},v1=${hmacSha256Hex(secreto, manifiestoMercadoPago(dataId, requestId, ts))}`
}
