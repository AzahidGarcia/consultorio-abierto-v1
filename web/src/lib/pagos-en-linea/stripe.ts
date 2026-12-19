// ============================================================
// Adaptador de Stripe (Checkout Sessions), solo con fetch.
//
// Documentación seguida (consultada el 2026-12-18):
//   Crear el cobro:  https://docs.stripe.com/api/checkout/sessions/create
//   Avisos y firma:  https://docs.stripe.com/webhooks  ("Verify webhook signatures manually")
//
// Cómo funciona:
//   1. crearCobro() crea una "Checkout Session" con un solo renglón por el
//      monto del cobro y devuelve la URL de la página de pago de Stripe.
//   2. Stripe avisa a /api/pagos-en-linea/aviso con estos eventos:
//        checkout.session.completed            → pagado si payment_status es 'paid'
//        checkout.session.async_payment_succeeded → pagado (por ejemplo, OXXO)
//        checkout.session.async_payment_failed    → fallido
//      En Stripe el destino del aviso debe usar el formato "Snapshot"
//      (trae el objeto completo en data.object).
// ============================================================

import { verificarFirmaStripe, FirmaInvalidaError } from './firmas'
import type { AvisoPago, DatosCobro, ProveedorPago } from './index'

const API_STRIPE = 'https://api.stripe.com/v1/checkout/sessions'

// Lo mínimo que leemos de una Checkout Session
interface SesionStripe {
  object?: string
  id?: string
  url?: string
  client_reference_id?: string | null
  metadata?: Record<string, string> | null
  payment_status?: string
  amount_total?: number | null
  currency?: string | null
}

export function crearProveedorStripe(cfg: { llaveSecreta: string; secretoWebhook: string }): ProveedorPago {
  return {
    nombre: 'stripe',

    async crearCobro(p: DatosCobro) {
      // Stripe recibe los datos como formulario (application/x-www-form-urlencoded)
      const cuerpo = new URLSearchParams()
      cuerpo.set('mode', 'payment')
      cuerpo.set('line_items[0][price_data][currency]', p.moneda.toLowerCase())
      cuerpo.set('line_items[0][price_data][unit_amount]', String(p.montoCentavos))
      cuerpo.set('line_items[0][price_data][product_data][name]', p.concepto)
      cuerpo.set('line_items[0][quantity]', '1')
      cuerpo.set('success_url', p.urlExito)
      cuerpo.set('cancel_url', p.urlCancelar)
      cuerpo.set('client_reference_id', p.referencia)
      cuerpo.set('metadata[referencia]', p.referencia)
      if (p.correo) cuerpo.set('customer_email', p.correo)

      const res = await fetch(API_STRIPE, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.llaveSecreta}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          // Si este mismo cobro se reintenta, Stripe devuelve la misma sesión
          'Idempotency-Key': `cobro-${p.referencia}`,
        },
        body: cuerpo,
        signal: AbortSignal.timeout(15_000),
      })
      const datos = (await res.json().catch(() => ({}))) as SesionStripe & { error?: { message?: string } }
      if (!res.ok || !datos.url || !datos.id) {
        // El mensaje de Stripe no trae la llave: es seguro registrarlo
        throw new Error(`Stripe respondió ${res.status}: ${datos.error?.message ?? 'sin URL de pago'}`)
      }
      return { url: datos.url, idExterno: datos.id }
    },

    async leerAviso(req: Request): Promise<AvisoPago | null> {
      // La firma se calcula sobre el cuerpo EXACTO: hay que leerlo crudo
      const cuerpoCrudo = await req.text()
      const firma = verificarFirmaStripe({
        cuerpoCrudo,
        cabecera: req.headers.get('stripe-signature'),
        secreto: cfg.secretoWebhook,
      })
      if (!firma.ok) throw new FirmaInvalidaError(firma.motivo)

      const evento = JSON.parse(cuerpoCrudo) as { type?: string; data?: { object?: SesionStripe } }
      const sesion = evento.data?.object
      if (!sesion || sesion.object !== 'checkout.session' || !sesion.id) return null

      const referencia = sesion.client_reference_id ?? sesion.metadata?.referencia
      if (!referencia) return null

      let estado: AvisoPago['estado']
      switch (evento.type) {
        case 'checkout.session.completed':
          // Con pagos diferidos (OXXO, transferencia) la sesión se completa sin pago todavía
          estado = sesion.payment_status === 'paid' ? 'pagado' : 'pendiente'
          break
        case 'checkout.session.async_payment_succeeded':
          estado = 'pagado'
          break
        case 'checkout.session.async_payment_failed':
          estado = 'fallido'
          break
        default:
          return null   // otros eventos no nos interesan
      }

      return {
        referencia,
        idExterno: sesion.id,
        estado,
        montoCentavos: sesion.amount_total ?? 0,
        moneda: sesion.currency ? sesion.currency.toUpperCase() : undefined,
      }
    },
  }
}
