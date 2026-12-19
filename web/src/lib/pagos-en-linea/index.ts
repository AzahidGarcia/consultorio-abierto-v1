// ============================================================
// Pago en línea (OPCIONAL, apagado por defecto).
//
// Sirve para mandar a la persona atendida una "liga de pago" (Stripe o
// Mercado Pago) por el monto de su sesión. Cuando el proveedor avisa que
// se pagó, el pago se registra con la regla central de siempre
// (lib/domain/pagos.ts), con el mismo reparto que una transferencia.
//
// Una sola interfaz para cualquier proveedor: las rutas de API solo
// hablan con ProveedorPago; cada proveedor (stripe.ts, mercadopago.ts)
// traduce a su propia API usando solo fetch y node:crypto (sin SDK).
//
// SOLO SERVIDOR: aquí se leen llaves secretas. No lo importes en
// componentes de cliente ('use client').
//
// Para agregar otro proveedor:
//   1. Crea un archivo con una función que devuelva un ProveedorPago.
//   2. Agrégalo a PROVEEDORES_PAGO y a revisarConfigPagos() en config.ts.
//   3. Agrégalo al switch de proveedorActivo() de abajo y al CHECK de
//      cobros_en_linea.proveedor (migración nueva).
// ============================================================

import { revisarConfigPagos, urlBaseSitio, type NombreProveedorPago } from './config'
import { crearProveedorStripe } from './stripe'
import { crearProveedorMercadoPago } from './mercadopago'

export { FirmaInvalidaError } from './firmas'

export interface DatosCobro {
  montoCentavos: number      // monto del cobro, en centavos
  moneda: string             // 'MXN' (PAGOS_MONEDA)
  concepto: string           // lo que ve la persona en la página de pago
  referencia: string         // id de cobros_en_linea: así sabemos qué se pagó
  urlExito: string           // a dónde regresa si pagó
  urlCancelar: string        // a dónde regresa si se arrepintió o falló
  correo?: string            // para llenar el correo en la página de pago
}

export interface AvisoPago {
  referencia: string                             // id de cobros_en_linea
  idExterno: string                              // id del pago/sesión en el proveedor
  estado: 'pagado' | 'pendiente' | 'fallido'
  montoCentavos: number                          // lo que el proveedor dice que se cobró
  moneda?: string                                // en mayúsculas, si el proveedor la manda
}

export interface ProveedorPago {
  nombre: NombreProveedorPago
  // Crea el cobro y devuelve la URL de la página de pago del proveedor
  crearCobro(p: DatosCobro): Promise<{ url: string; idExterno: string }>
  // Lee un aviso (webhook). Devuelve null si no hay nada que hacer.
  // Lanza FirmaInvalidaError si la firma no es válida.
  leerAviso(req: Request): Promise<AvisoPago | null>
}

// Para no llenar el log con el mismo aviso en cada visita
let yaAvisado = false
function avisarUnaVez(mensaje: string) {
  if (yaAvisado) return
  yaAvisado = true
  console.error(mensaje)
}

// Devuelve el proveedor encendido con PAGOS_EN_LINEA, o null si está apagado
// o le falta alguna variable. Nunca tira la app: si falta algo lo registra
// en el log (solo NOMBRES de variables) y el sistema sigue sin pago en línea.
export function proveedorActivo(): ProveedorPago | null {
  const estado = revisarConfigPagos(process.env)

  if (estado.proveedor === 'desactivado') {
    if (estado.aviso) avisarUnaVez(`[pagos] ${estado.aviso} El pago en línea queda apagado.`)
    return null
  }
  if (!estado.listo) {
    avisarUnaVez(`[pagos] PAGOS_EN_LINEA=${estado.proveedor}, pero faltan: ${estado.faltan.join(', ')}. El pago en línea queda apagado.`)
    return null
  }
  if (!urlSitio()) {
    avisarUnaVez('[pagos] NEXT_PUBLIC_SITE_URL no es una URL válida (ejemplo: https://miconsultorio.mx). El pago en línea queda apagado.')
    return null
  }

  switch (estado.proveedor) {
    case 'stripe':
      return crearProveedorStripe({
        llaveSecreta: process.env.STRIPE_SECRET_KEY ?? '',
        secretoWebhook: process.env.STRIPE_WEBHOOK_SECRET ?? '',
      })
    case 'mercadopago':
      return crearProveedorMercadoPago({
        token: process.env.MERCADOPAGO_ACCESS_TOKEN ?? '',
        secretoWebhook: process.env.MERCADOPAGO_WEBHOOK_SECRET ?? '',
        urlAviso: `${urlSitio()}/api/pagos-en-linea/aviso`,
      })
  }
}

// Moneda del cobro (PAGOS_MONEDA, MXN por defecto)
export function monedaPagos(): string {
  return revisarConfigPagos(process.env).moneda
}

// URL pública del sitio sin "/" final, o null si no está bien escrita
export function urlSitio(): string | null {
  return urlBaseSitio(process.env.NEXT_PUBLIC_SITE_URL)
}
