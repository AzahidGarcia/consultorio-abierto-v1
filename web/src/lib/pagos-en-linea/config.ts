// ============================================================
// ¿Está encendido el pago en línea y le falta algo?
//
// Regla que vive aquí: el pago en línea es OPCIONAL y viene APAGADO.
// Se enciende con la variable PAGOS_EN_LINEA (solo servidor):
//   desactivado (o vacía)  → el consultorio funciona como siempre: los pagos se registran a mano
//   stripe                 → necesita STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET
//   mercadopago            → necesita MERCADOPAGO_ACCESS_TOKEN
//                            (MERCADOPAGO_WEBHOOK_SECRET es opcional pero recomendado)
// En los dos casos se necesita NEXT_PUBLIC_SITE_URL (la URL pública del
// sitio) para las páginas de regreso y el aviso de pago.
//
// Esta función solo revisa NOMBRES de variables y si tienen algo escrito:
// nunca devuelve ni registra sus valores. La usan el botón de "liga de pago" (para decidir
// si se muestra) y la página /instalar.
//
// Si cambias esto, revisa docs/MAPA.md para ver a quién afecta.
// ============================================================

import { marcaTexto } from '../idiomas/nucleo.ts'

export const PROVEEDORES_PAGO = ['stripe', 'mercadopago'] as const
export type NombreProveedorPago = (typeof PROVEEDORES_PAGO)[number]

export const NOMBRE_VISIBLE_PROVEEDOR: Record<NombreProveedorPago, string> = {
  stripe: 'Stripe',
  mercadopago: 'Mercado Pago',
}

export interface VariablesPago {
  // Firma de índice: permite pasar process.env completo (ProcessEnv) sin que
  // TypeScript lo rechace por "no tener propiedades en común" (TS2559).
  [nombre: string]: string | undefined
  PAGOS_EN_LINEA?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
  MERCADOPAGO_ACCESS_TOKEN?: string
  MERCADOPAGO_WEBHOOK_SECRET?: string
  PAGOS_MONEDA?: string
  NEXT_PUBLIC_SITE_URL?: string
}

export interface EstadoPagos {
  // 'desactivado' si la variable está vacía, dice "desactivado" o trae un valor desconocido
  proveedor: NombreProveedorPago | 'desactivado'
  // true cuando el proveedor está elegido y tiene todo lo obligatorio
  listo: boolean
  // Nombres de variables obligatorias que faltan
  faltan: string[]
  // Nombres de variables opcionales recomendadas que faltan
  recomendadas: string[]
  // Si PAGOS_EN_LINEA trae algo que no entendemos, aquí va el aviso
  aviso: string | null
  // Moneda del cobro (MXN por defecto), en mayúsculas
  moneda: string
}

const lleno = (v: string | undefined) => String(v ?? '').trim() !== ''

export function revisarConfigPagos(env: VariablesPago): EstadoPagos {
  const elegido = String(env.PAGOS_EN_LINEA ?? '').trim().toLowerCase()
  const moneda = lleno(env.PAGOS_MONEDA) ? String(env.PAGOS_MONEDA).trim().toUpperCase() : 'MXN'
  const base = { faltan: [] as string[], recomendadas: [] as string[], aviso: null as string | null, moneda }

  if (elegido === '' || elegido === 'desactivado') {
    return { ...base, proveedor: 'desactivado', listo: false }
  }
  if (elegido !== 'stripe' && elegido !== 'mercadopago') {
    return {
      ...base, proveedor: 'desactivado', listo: false,
      aviso: marcaTexto('PAGOS_EN_LINEA solo acepta: desactivado, stripe o mercadopago.'),
    }
  }

  const faltan: string[] = []
  const recomendadas: string[] = []
  if (!lleno(env.NEXT_PUBLIC_SITE_URL)) faltan.push('NEXT_PUBLIC_SITE_URL')

  if (elegido === 'stripe') {
    if (!lleno(env.STRIPE_SECRET_KEY)) faltan.push('STRIPE_SECRET_KEY')
    // Sin el secreto del webhook no hay forma segura de saber que un pago es real
    if (!lleno(env.STRIPE_WEBHOOK_SECRET)) faltan.push('STRIPE_WEBHOOK_SECRET')
  } else {
    if (!lleno(env.MERCADOPAGO_ACCESS_TOKEN)) faltan.push('MERCADOPAGO_ACCESS_TOKEN')
    // Opcional: el pago siempre se confirma consultando a Mercado Pago con el token,
    // pero la firma evita que cualquiera haga llamadas falsas al sistema.
    if (!lleno(env.MERCADOPAGO_WEBHOOK_SECRET)) recomendadas.push('MERCADOPAGO_WEBHOOK_SECRET')
  }

  return { ...base, proveedor: elegido, listo: faltan.length === 0, faltan, recomendadas }
}

// URL base sin "/" al final. Devuelve null si no es una URL http(s) válida.
export function urlBaseSitio(valor: string | undefined): string | null {
  const limpio = String(valor ?? '').trim().replace(/\/+$/, '')
  try {
    const url = new URL(limpio)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return limpio
  } catch {
    return null
  }
}
