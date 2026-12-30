/**
 * Traductor para el servidor: páginas, metadatos, acciones y rutas de API.
 *   const { t, formatDate } = await getT()
 * En componentes de cliente usa useT() de ./cliente.
 */
import { cookies } from 'next/headers'
import { cargarIdioma, type Idiomas } from './catalogos'
import { leerIdiomaGeneral } from './general'
import { COOKIE_IDIOMA, elegirIdioma, type Idioma } from './nucleo'

/**
 * Idioma de quien hace la petición, en este orden:
 *   1. cookie "idioma": lo que eligió en el selector. Si tiene sesión, el
 *      proxy (src/proxy.ts) la llena con el idioma guardado en su cuenta, así
 *      que el de la cuenta gana sin consultar la base en cada página.
 *   2. idioma general de la plataforma (Panel → Configuración).
 *   3. variable IDIOMA_POR_DEFECTO de la instalación.
 *   4. español de México.
 */
export async function idiomaActivo(): Promise<Idioma> {
  const galletas = await cookies()
  return elegirIdioma(galletas.get(COOKIE_IDIOMA)?.value, await leerIdiomaGeneral(), process.env.IDIOMA_POR_DEFECTO)
}

/**
 * Idioma general de la plataforma, sin mirar quién lo pide: el que eligió
 * coordinación en Configuración o, si no eligió, IDIOMA_POR_DEFECTO.
 */
export async function idiomaGeneral(): Promise<Idioma> {
  return elegirIdioma(await leerIdiomaGeneral(), process.env.IDIOMA_POR_DEFECTO)
}

export async function getT(): Promise<Idiomas> {
  return cargarIdioma(await idiomaActivo())
}

/**
 * Traductor en el IDIOMA GENERAL de la plataforma (ver idiomaGeneral), sin
 * mirar quién lo pide. Para lo que va a leer otra persona (un resumen que se
 * guarda en Aprobaciones, el concepto de un cobro en línea) o cuando el
 * servidor actúa solo. El nombre se quedó de cuando este idioma solo venía
 * de la instalación (IDIOMA_POR_DEFECTO).
 */
export async function getTInstalacion(): Promise<Idiomas> {
  return cargarIdioma(await idiomaGeneral())
}
