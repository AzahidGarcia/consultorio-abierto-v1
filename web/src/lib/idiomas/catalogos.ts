/**
 * Dónde está el catálogo de cada idioma. Cada .json se descarga solo cuando
 * alguien usa ese idioma (en español no se descarga nada).
 */
import { NICHO } from '@/config/nichos'
import { crearFormatos, type Formatos } from './formatos'
import { crearTraductor, juntarCatalogos, IDIOMA_PADRE, type Catalogo, type Idioma, type Traductor } from './nucleo'

const CATALOGOS: Partial<Record<Idioma, () => Promise<{ default: unknown }>>> = {
  'es-419': () => import('@/idiomas/es-419.json'),
  en: () => import('@/idiomas/en.json'),
  'en-GB': () => import('@/idiomas/en-GB.json'),
  'zh-CN': () => import('@/idiomas/zh-CN.json'),
  ja: () => import('@/idiomas/ja.json'),
  'pt-BR': () => import('@/idiomas/pt-BR.json'),
  'pt-PT': () => import('@/idiomas/pt-PT.json'),
  de: () => import('@/idiomas/de.json'),
}

/** Todo lo que necesita una pantalla: textos, plurales, fechas y dinero. */
export type Idiomas = Traductor & Formatos

const listos = new Map<Idioma, Promise<Idiomas>>()

async function armar(idioma: Idioma): Promise<Idiomas> {
  const padre = IDIOMA_PADRE[idioma]
  const partes = await Promise.all([padre && CATALOGOS[padre]?.(), CATALOGOS[idioma]?.()])
  const catalogo = juntarCatalogos(...partes.flatMap((p) => (p ? [p.default as Catalogo] : [])))
  const traductor = crearTraductor(idioma, catalogo, NICHO)
  return { ...traductor, ...crearFormatos(traductor) }
}

/** Traductor de un idioma. Se arma una vez y se reutiliza (siempre la misma promesa). */
export function cargarIdioma(idioma: Idioma): Promise<Idiomas> {
  let promesa = listos.get(idioma)
  if (!promesa) {
    promesa = armar(idioma)
    listos.set(idioma, promesa)
  }
  return promesa
}
