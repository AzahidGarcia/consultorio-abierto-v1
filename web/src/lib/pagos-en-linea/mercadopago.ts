// ============================================================
// Adaptador de Mercado Pago (Checkout Pro), solo con fetch.
//
// Documentación seguida (consultada el 2026-12-18):
//   Crear preferencia: https://www.mercadopago.com.br/developers/es/reference/online-payments/checkout-pro-preferences/create-preference/post
//   Consultar pago:    https://www.mercadopago.com.mx/developers/es/reference/payments/_payments_id/get
//   Avisos (webhooks): https://www.mercadopago.com.br/developers/es/docs/checkout-pro/payment-notifications
//   Firma x-signature: https://www.mercadopago.com.mx/developers/en/docs/checkout-api-orders/optional-notifications
//
// Cómo funciona:
//   1. crearCobro() crea una "preferencia" por el monto del cobro y devuelve
//      init_point (la página de pago). En modo prueba también se usa
//      init_point: la documentación pide no usar sandbox_init_point.
//   2. Mercado Pago avisa a /api/pagos-en-linea/aviso con ?type=payment&data.id=<id>.
//      Si hay MERCADOPAGO_WEBHOOK_SECRET se verifica la firma x-signature.
//   3. En TODOS los casos la fuente de verdad es consultar el pago a la API
//      de Mercado Pago con nuestro token: el aviso solo dice "algo cambió".
//
// Las notificaciones viejas tipo IPN (?topic=payment&id=...) se ignoran:
// llegan sin firma y el sistema usa el formato Webhooks.
// ============================================================

import { verificarFirmaMercadoPago, FirmaInvalidaError } from './firmas'
import type { AvisoPago, DatosCobro, ProveedorPago } from './index'

const API_MP = 'https://api.mercadopago.com'

// Mercado Pago descarta en silencio las URLs que no son https (por ejemplo
// http://localhost). Si mandáramos auto_return sin URL de éxito válida,
// rechazaría la preferencia; por eso solo los mandamos con https.
const esHttps = (url: string) => url.startsWith('https://')

export function crearProveedorMercadoPago(cfg: { token: string; secretoWebhook: string; urlAviso: string }): ProveedorPago {
  return {
    nombre: 'mercadopago',

    async crearCobro(p: DatosCobro) {
      const preferencia: Record<string, unknown> = {
        items: [{
          id: p.referencia,
          title: p.concepto,
          quantity: 1,
          // Mercado Pago recibe PESOS con hasta dos decimales, no centavos
          unit_price: p.montoCentavos / 100,
          currency_id: p.moneda,
        }],
        // Hasta 64 caracteres: el id del cobro (UUID) mide 36
        external_reference: p.referencia,
        back_urls: { success: p.urlExito, failure: p.urlCancelar, pending: p.urlExito },
      }
      if (p.correo) preferencia.payer = { email: p.correo }
      if (esHttps(p.urlExito)) preferencia.auto_return = 'approved'
      if (esHttps(cfg.urlAviso)) preferencia.notification_url = cfg.urlAviso

      const res = await fetch(`${API_MP}/checkout/preferences`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(preferencia),
        signal: AbortSignal.timeout(15_000),
      })
      const datos = (await res.json().catch(() => ({}))) as { id?: string; init_point?: string; message?: string }
      if (!res.ok || !datos.init_point || !datos.id) {
        throw new Error(`Mercado Pago respondió ${res.status}: ${datos.message ?? 'sin URL de pago'}`)
      }
      return { url: datos.init_point, idExterno: datos.id }
    },

    async leerAviso(req: Request): Promise<AvisoPago | null> {
      const url = new URL(req.url)
      const cuerpoCrudo = await req.text()
      let cuerpo: { type?: string; data?: { id?: string | number } } = {}
      try { cuerpo = cuerpoCrudo ? JSON.parse(cuerpoCrudo) : {} } catch { cuerpo = {} }

      // Formato Webhooks: type y data.id llegan en la URL y también en el cuerpo
      const tipo = url.searchParams.get('type') ?? cuerpo.type
      const idEnUrl = url.searchParams.get('data.id')
      const dataId = idEnUrl ?? (cuerpo.data?.id != null ? String(cuerpo.data.id) : null)
      if (tipo !== 'payment' || !dataId) return null

      // Firma (opcional pero recomendada): usa el data.id de la URL
      if (cfg.secretoWebhook) {
        const firma = verificarFirmaMercadoPago({
          dataId: idEnUrl ?? dataId,
          requestId: req.headers.get('x-request-id'),
          cabecera: req.headers.get('x-signature'),
          secreto: cfg.secretoWebhook,
        })
        if (!firma.ok) throw new FirmaInvalidaError(firma.motivo)
      }

      // Los ids de pago son numéricos: cualquier otra cosa se ignora
      if (!/^\d+$/.test(dataId)) return null

      // Fuente de verdad: preguntarle a Mercado Pago por el pago
      const res = await fetch(`${API_MP}/v1/payments/${dataId}`, {
        headers: { Authorization: `Bearer ${cfg.token}` },
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status} al consultar el pago`)
      const pago = (await res.json()) as {
        id?: number | string
        status?: string
        external_reference?: string | null
        transaction_amount?: number
        currency_id?: string
      }
      if (!pago.external_reference || pago.id == null) return null

      let estado: AvisoPago['estado'] = 'pendiente'
      if (pago.status === 'approved') estado = 'pagado'
      else if (pago.status === 'rejected' || pago.status === 'cancelled') estado = 'fallido'

      return {
        referencia: pago.external_reference,
        idExterno: String(pago.id),
        estado,
        montoCentavos: Math.round(Number(pago.transaction_amount ?? 0) * 100),
        moneda: pago.currency_id ? pago.currency_id.toUpperCase() : undefined,
      }
    },
  }
}
