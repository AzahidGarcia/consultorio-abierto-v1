/**
 * Configuración de marca del sitio.
 *
 * Hay tres formas de adaptar la marca, de la más fácil a la más técnica:
 *
 * 1. Sin tocar código: define variables de entorno NEXT_PUBLIC_* en Vercel
 *    (o en web/.env.local). Ver web/.env.example, sección "Nicho y marca".
 * 2. Eligiendo un nicho (NEXT_PUBLIC_NICHO): cambia el eslogan y la
 *    descripción a los del tipo de práctica (ver src/config/nichos.ts).
 * 3. Editando los valores por defecto de este archivo.
 *
 * Orden de prioridad de cada campo: variable de entorno, luego el preset del
 * nicho (solo eslogan, descripción y si hay donativos), luego el valor
 * escrito aquí.
 *
 * Todos los componentes públicos y del panel leen de aquí en vez de tener el
 * nombre escrito a mano.
 */
import { NICHO } from './nichos'

/**
 * Devuelve el valor de una variable de entorno si viene con texto, o el valor
 * por defecto si viene vacía o no existe.
 *
 * Ojo: recibe el VALOR, no el nombre de la variable. Next solo sustituye las
 * variables NEXT_PUBLIC_* cuando se escriben literalmente como
 * `process.env.NEXT_PUBLIC_ALGO`; si se leyeran con process.env[nombre], el
 * navegador las vería vacías. Por eso cada llamada de abajo escribe la
 * variable completa.
 */
function envOr(valorEnv: string | undefined, porDefecto: string): string {
  return valorEnv !== undefined && valorEnv.trim() !== '' ? valorEnv.trim() : porDefecto
}

/** Igual que envOr, pero para sí/no ("true", "1", "si" encienden; "false", "0", "no" apagan). */
function envBool(valorEnv: string | undefined, porDefecto: boolean): boolean {
  const v = (valorEnv ?? '').trim().toLowerCase()
  if (['true', '1', 'si', 'sí', 'yes'].includes(v)) return true
  if (['false', '0', 'no'].includes(v)) return false
  return porDefecto
}

/** Saca el @usuario de una URL de Instagram (https://instagram.com/usuario). */
function handleDeInstagram(url: string): string {
  const limpio = url.replace(/\/+$/, '').split('?')[0]
  const usuario = limpio.split('/').pop() ?? ''
  return usuario ? `@${usuario}` : ''
}

const instagramUrl = envOr(process.env.NEXT_PUBLIC_INSTAGRAM_URL, '')

export const siteConfig = {
  /** Nombre corto que aparece en el logo, títulos y textos. */
  name: envOr(process.env.NEXT_PUBLIC_NOMBRE_ORGANIZACION, 'Consultorio Abierto'),
  /** Razón social (aparece en el pie de página, aviso de privacidad y datos de donativo). */
  legalName: envOr(process.env.NEXT_PUBLIC_RAZON_SOCIAL, 'Tu Organización'),
  /** Frase corta para la cabecera / metadatos. */
  tagline: envOr(process.env.NEXT_PUBLIC_ESLOGAN, NICHO.sitio.tagline),
  /** Descripción larga para SEO y pie de página. */
  description: envOr(process.env.NEXT_PUBLIC_DESCRIPCION, NICHO.sitio.descripcion),
  /** Ciudad o región donde opera la organización (texto libre). */
  location: envOr(process.env.NEXT_PUBLIC_CIUDAD, 'Tu ciudad'),
  /** Correo público de contacto. */
  contactEmail: envOr(process.env.NEXT_PUBLIC_CORREO_CONTACTO, 'contacto@example.org'),
  /** WhatsApp de la coordinación (solo dígitos con lada, p. ej. 5215500000000). */
  whatsappCoordinator: process.env.NEXT_PUBLIC_WHATSAPP_COORDINATOR ?? '',
  /** Redes sociales. Deja la URL vacía para ocultar el enlace. */
  social: {
    instagramUrl,
    /** Se calcula solo a partir de la URL (https://instagram.com/usuario => @usuario). */
    instagramHandle: handleDeInstagram(instagramUrl),
  },
  /**
   * Aviso de privacidad (LFPDPPP). Se muestra en /aviso-de-privacidad.
   * La organización que usa el sistema es la "responsable" de los datos:
   * reemplaza estos valores y revisa el texto del aviso con asesoría legal.
   */
  privacy: {
    /** Domicilio de la organización responsable de los datos. */
    address: envOr(process.env.NEXT_PUBLIC_DOMICILIO, 'Domicilio de tu organización'),
    /** Correo para ejercer derechos ARCO (acceso, rectificación, cancelación, oposición). */
    contactEmail: envOr(process.env.NEXT_PUBLIC_CORREO_PRIVACIDAD, 'privacidad@example.org'),
    /** Fecha de la última actualización del aviso (AAAA-MM-DD). */
    lastUpdated: '2026-12-18',
  },
  /**
   * Datos para donativos (se muestran en /donantes).
   * `enabled` apaga toda la sección: enlaces del menú y del pie de página,
   * el bloque de la página de inicio y la propia página /donantes.
   * Por defecto solo se enciende en el nicho de psicología comunitaria.
   */
  donations: {
    enabled: envBool(process.env.NEXT_PUBLIC_DONATIVOS_ACTIVOS, NICHO.sugerido.donativos),
    email: envOr(process.env.NEXT_PUBLIC_DONATIVOS_CORREO, 'donaciones@example.org'),
    beneficiary: envOr(process.env.NEXT_PUBLIC_DONATIVOS_BENEFICIARIO, 'Tu Organización'),
    bank: envOr(process.env.NEXT_PUBLIC_DONATIVOS_BANCO, 'Nombre del banco'),
    clabe: envOr(process.env.NEXT_PUBLIC_DONATIVOS_CLABE, '000000000000000000'),
    account: envOr(process.env.NEXT_PUBLIC_DONATIVOS_CUENTA, '0000000000'),
  },
}

export type SiteConfig = typeof siteConfig
