/**
 * Traductor para el servidor: páginas, metadatos, acciones y rutas de API.
 *   const { t, formatDate } = await getT()
 * En componentes de cliente usa useT() de ./cliente.
 */
import { cookies } from 'next/headers'
import { cargarIdioma, type Idiomas } from './catalogos'
import { COOKIE_IDIOMA, elegirIdioma, type Idioma } from './nucleo'

/** Idioma de quien hace la petición (cookie) o, si no eligió, el de la instalación. */
export async function idiomaActivo(): Promise<Idioma> {
  const galletas = await cookies()
  return elegirIdioma(galletas.get(COOKIE_IDIOMA)?.value, process.env.IDIOMA_POR_DEFECTO)
}

export async function getT(): Promise<Idiomas> {
  return cargarIdioma(await idiomaActivo())
}

/**
 * Traductor en el idioma de la instalación, sin mirar quién lo pide. Para lo
 * que va a leer otra persona (un mensaje para enviar, una exportación
 * compartida) o cuando el servidor actúa solo.
 */
export function getTInstalacion(): Promise<Idiomas> {
  return cargarIdioma(elegirIdioma(undefined, process.env.IDIOMA_POR_DEFECTO))
}
