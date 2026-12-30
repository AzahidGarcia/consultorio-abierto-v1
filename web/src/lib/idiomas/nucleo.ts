/**
 * El traductor de la app (reglas puras: sin cookies, sin React, sin archivos).
 *
 * La CLAVE de cada texto es el propio texto en español:
 *   t('Guardar cambios')
 *   t('Faltan {n} días', { n: 3 })
 *   t('Abierto', undefined, 'estado de la cuenta')   mismo texto, otro sentido
 *   tn(n, '{n} pago', '{n} pagos')                   singular y plural
 * Si falta la traducción sale el español: la pantalla nunca se rompe.
 *
 * En el catálogo (src/idiomas/<LANG>.json, clave → traducción):
 *   "Guardar cambios": "Save changes"
 *   "Abierto||estado de la cuenta": "Open"           texto||contexto
 *   "{n} pago": { "one": "{n} payment", "other": "{n} payments" }
 *                                                    en tn la clave es el singular
 *
 * PALABRAS DEL NICHO. Las palabras que cambian con el tipo de práctica
 * (paciente, estudiante, sesión, clase...) son variables que se llenan solas,
 * ya en el idioma activo: t('Agregar {persona}') da "Agregar paciente" o "Add
 * student". La lista está en PALABRAS_NICHO. Una traducción puede usar las que
 * necesite ({persona}, {personas}, {Persona}, {Personas}) aunque el español
 * use otra, y elegir según el género de la palabra en ese idioma:
 *   "Kein(e) ...": "{persona:m=Kein|f=Keine|n=Kein} {persona}"
 * Cada palabra se traduce en el catálogo con el contexto "nicho"
 * ("paciente||nicho": "patient") y su género con "género" (m, f o n).
 *
 * La MONEDA y la ZONA HORARIA no dependen del idioma. Nunca guardes ni
 * compares un texto ya traducido.
 *
 * Quién lo usa: servidor.ts (páginas y API) y cliente.tsx (componentes).
 * Guía completa: scripts/idiomas/README.md.
 */

/** Cada idioma con su nombre en su propio idioma (así sale en el selector). */
export const IDIOMAS = {
  'es-MX': 'Español (México)',
  'es-419': 'Español (Latinoamérica)',
  en: 'English',
  'en-GB': 'English (UK)',
  'zh-CN': '简体中文',
  ja: '日本語',
  'pt-BR': 'Português (Brasil)',
  'pt-PT': 'Português (Portugal)',
  de: 'Deutsch',
} as const

/** "pseudo" no es un idioma: es el modo de prueba (solo en desarrollo). */
export type Idioma = keyof typeof IDIOMAS | 'pseudo'
export const IDIOMA_BASE: Idioma = 'es-MX'

/**
 * Variantes regionales: su archivo solo trae lo distinto y lo demás sale del
 * idioma de la derecha. Ejemplo: pt-PT → pt-BR → español.
 */
export const IDIOMA_PADRE: Partial<Record<Idioma, Idioma>> = { 'pt-PT': 'pt-BR', 'en-GB': 'en' }

/**
 * Cookie con el idioma de esta persona en este navegador. La escribe el
 * selector y, si hay sesión, el proxy la llena con el idioma guardado en su
 * cuenta (profiles.idioma), para no consultar la base en cada página.
 */
export const COOKIE_IDIOMA = 'idioma'

/**
 * Cookie que dice "el idioma de la cuenta {user.id} ya se copió a la cookie
 * idioma". Mientras exista con el id de quien tiene la sesión, el proxy no
 * vuelve a leer la base. Dura poco (DURACION_IDIOMA_SYNC) para que un cambio
 * hecho en otro equipo, o por coordinación en Usuarios, llegue a las sesiones
 * abiertas en unos minutos sin leer la base en cada petición.
 */
export const COOKIE_IDIOMA_SYNC = 'idioma_sync'
/** 10 minutos, en segundos (maxAge de la cookie). */
export const DURACION_IDIOMA_SYNC = 10 * 60

export function esIdioma(valor: unknown): valor is Idioma {
  if (valor === 'pseudo') return process.env.NODE_ENV !== 'production'
  return typeof valor === 'string' && Object.hasOwn(IDIOMAS, valor)
}

/** Idiomas que se pueden guardar en la base (cuenta o idioma general). */
export type IdiomaGuardable = keyof typeof IDIOMAS

/**
 * ¿Se puede guardar en la base? Como esIdioma, pero sin "pseudo" (es solo
 * para probar en desarrollo) y sin depender de NODE_ENV. La lista es la misma
 * del CHECK de profiles.idioma (migración 052).
 */
export function esIdiomaGuardable(valor: unknown): valor is IdiomaGuardable {
  return typeof valor === 'string' && Object.hasOwn(IDIOMAS, valor)
}

/**
 * Qué idioma se usa: el primero válido de los candidatos, en el orden en que
 * llegan; si ninguno sirve, español de México. No se deduce del navegador.
 * El orden normal (lib/idiomas/servidor.ts) es: cookie del navegador (que ya
 * trae el idioma guardado en la cuenta, ver proxy.ts) → idioma general de la
 * plataforma (Configuración) → variable IDIOMA_POR_DEFECTO.
 */
export function elegirIdioma(...candidatos: Array<string | null | undefined>): Idioma {
  for (const candidato of candidatos) {
    // Las variables de entorno pueden traer espacios de más
    const limpio = typeof candidato === 'string' ? candidato.trim() : candidato
    if (esIdioma(limpio)) return limpio
  }
  return IDIOMA_BASE
}

/** Código para <html lang> y para Intl (fechas y números). */
export function localeDe(idioma: Idioma): string {
  return idioma === 'pseudo' ? IDIOMA_BASE : idioma
}

export type Variables = Record<string, string | number>
export type FormasPlural = Partial<Record<Intl.LDMLPluralRule, string>>
export type Catalogo = Record<string, string | FormasPlural>

/**
 * Texto constante que todavía no se traduce (ver marca()). A propósito NO es
 * un string para TypeScript: si alguien lo pinta sin pasar por t(), no compila.
 */
export type Texto = { readonly __texto: 'tradúcelo con t()' }

/**
 * Marca un texto escrito fuera de una función (listas y etiquetas constantes)
 * para que el extractor lo vea. No traduce: se traduce al pintarlo, con
 * t(texto). Traducirlo ahí lo dejaría fijo en el idioma del arranque.
 */
export function marca(texto: string): Texto {
  return texto as unknown as Texto
}

/**
 * Igual que marca(), pero de tipo string: para cuando una librería pide un
 * string (los mensajes de zod) o el texto puede venir también de otro lado.
 * Aquí TypeScript no avisa si falta el t(): recuerda ponerlo.
 */
export function marcaTexto(texto: string): string {
  return texto
}

export interface Traductor {
  idioma: Idioma
  /** Para Intl: new Intl.DateTimeFormat(locale, …). */
  locale: string
  t: (texto: string | Texto, variables?: Variables, contexto?: string) => string
  tn: (n: number, singular: string, plural: string, variables?: Variables, contexto?: string) => string
}

/** Clave del catálogo: el texto, y si hay contexto "texto||contexto". */
export function claveDe(texto: string, contexto?: string): string {
  return contexto ? `${texto}||${contexto}` : texto
}

/** Junta el catálogo de un idioma con el de su padre: gana lo más específico. */
export function juntarCatalogos(...delGeneralAlEspecifico: Catalogo[]): Catalogo {
  const junto: Catalogo = {}
  for (const catalogo of delGeneralAlEspecifico) {
    // "" significa "falta": no debe tapar lo que sí tradujo el padre
    for (const [clave, valor] of Object.entries(catalogo)) if (valor !== '') junto[clave] = valor
  }
  return junto
}

// ── Palabras del nicho ────────────────────────────────────────────────

/** Lo que se usa de cada preset de src/config/nichos.ts (en español). */
type Par = { singular: string; plural: string }
export type NichoParaTraducir = {
  terminos: {
    persona: Par; profesional: Par; sesion: Par; sala: Par; organizacion: Par; nota: Par; expediente: Par
    servicio: string; proceso: string; tituloProfesionales: string
  }
  estados: { discharged: string; accionAlta: string }
}

/** Variable → de qué término sale y en qué número. */
const PARES = {
  persona: ['persona', 'singular'], personas: ['persona', 'plural'],
  profesional: ['profesional', 'singular'], profesionales: ['profesional', 'plural'],
  sesion: ['sesion', 'singular'], sesiones: ['sesion', 'plural'],
  sala: ['sala', 'singular'], salas: ['sala', 'plural'],
  organizacion: ['organizacion', 'singular'], organizaciones: ['organizacion', 'plural'],
  nota: ['nota', 'singular'], notas: ['nota', 'plural'],
  expediente: ['expediente', 'singular'], expedientes: ['expediente', 'plural'],
} as const

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Todas las variables que se llenan solas: {persona}, {Personas}, {servicio}... */
export const PALABRAS_NICHO: readonly string[] = [...Object.keys(PARES), 'servicio', 'proceso', 'accionAlta']
  .flatMap((nombre) => [nombre, mayuscula(nombre)])
  .concat('tituloProfesionales', 'estadoAlta')

type Palabra = { texto: string; genero: string }

/** Traduce una vez las palabras del nicho activo al idioma del catálogo. */
function palabrasDelNicho(nicho: NichoParaTraducir | undefined, catalogo: Catalogo): Record<string, Palabra> {
  const palabras: Record<string, Palabra> = {}
  if (!nicho) return palabras
  const { terminos, estados } = nicho
  const buscar = (clave: string): string => {
    const valor = Object.hasOwn(catalogo, clave) ? catalogo[clave] : ''
    return typeof valor === 'string' ? valor : ''
  }
  const agregar = (nombre: string, enEspanol: string, singular: string) => {
    const texto = buscar(claveDe(enEspanol, 'nicho')) || enEspanol
    const genero = buscar(claveDe(singular, 'género')) || 'm'
    palabras[nombre] = { texto, genero }
    palabras[mayuscula(nombre)] = { texto: mayuscula(texto), genero }
  }
  for (const [nombre, [termino, numero]] of Object.entries(PARES)) {
    agregar(nombre, terminos[termino][numero], terminos[termino].singular)
  }
  agregar('servicio', terminos.servicio, terminos.servicio)
  agregar('proceso', terminos.proceso, terminos.proceso)
  agregar('accionAlta', estados.accionAlta, estados.accionAlta)
  // Etiquetas que se citan dentro de una frase: se traducen igual que en su pantalla
  palabras.tituloProfesionales = { texto: buscar(terminos.tituloProfesionales) || terminos.tituloProfesionales, genero: 'm' }
  palabras.estadoAlta = { texto: buscar(estados.discharged) || estados.discharged, genero: 'm' }
  return palabras
}

/** Elige la forma según el género: ('f', 'm=Kein|f=Keine') → 'Keine'. */
function porGenero(genero: string, opciones: string): string {
  const formas = opciones.split('|').map((o) => o.split('='))
  return (formas.find(([g]) => g === genero) ?? formas[0])[1] ?? ''
}

/** Cambia {nombre} por su valor. Una variable que no llegó se deja como está. */
function ponerVariables(texto: string, palabras: Record<string, Palabra>, variables: Variables = {}): string {
  return texto.replace(/\{(\w+)(?::([^{}]*))?\}/g, (todo, nombre: string, opciones?: string) => {
    if (opciones === undefined && Object.hasOwn(variables, nombre)) return String(variables[nombre])
    if (!Object.hasOwn(palabras, nombre)) return todo
    const palabra = palabras[nombre]
    return opciones === undefined ? palabra.texto : porGenero(palabra.genero, opciones)
  })
}

// ── El traductor ──────────────────────────────────────────────────────

/** Arma el traductor de un idioma con su catálogo ya junto y el nicho activo. */
export function crearTraductor(idioma: Idioma, catalogo: Catalogo = {}, nicho?: NichoParaTraducir): Traductor {
  const locale = localeDe(idioma)
  const plurales = new Intl.PluralRules(locale)
  const palabras = palabrasDelNicho(nicho, catalogo)
  const acabado = idioma === 'pseudo' ? pseudotraducir : (texto: string) => texto
  const buscar = (clave: string) => (Object.hasOwn(catalogo, clave) ? catalogo[clave] : undefined)

  return {
    idioma,
    locale,
    t(texto, variables, contexto) {
      const original = texto as string
      const traducido = buscar(claveDe(original, contexto))
      return ponerVariables(acabado(typeof traducido === 'string' && traducido ? traducido : original), palabras, variables)
    },
    tn(n, singular, plural, variables, contexto) {
      const formas = buscar(claveDe(singular, contexto))
      const traducido = typeof formas === 'object' ? formas[plurales.select(n)] || formas.other : undefined
      // Sin traducción decide la regla del español: solo el 1 es singular
      return ponerVariables(acabado(traducido || (n === 1 ? singular : plural)), palabras, { n, ...variables })
    },
  }
}

/** Lista de opciones constante (label marcado con marca()) → opciones ya traducidas. */
export function traducirOpciones<O extends { label: Texto }>(t: Traductor['t'], opciones: readonly O[]): Array<Omit<O, 'label'> & { label: string }> {
  return opciones.map((opcion) => ({ ...opcion, label: t(opcion.label) }))
}

/**
 * Para valores que pueden ser de fábrica o escritos por la gente (la nota de un
 * rechazo, la etiqueta de un parámetro): traduce solo los de fábrica.
 *
 * deFabrica puede ser una lista (el texto guardado es la clave del catálogo) o
 * un mapa texto guardado → frase que se pinta. El mapa sirve cuando la frase
 * cambió (por ejemplo, para usar las palabras del nicho) pero la base todavía
 * guarda el texto de antes.
 */
export function traducirSiEsDeFabrica(
  t: Traductor['t'],
  valor: string,
  deFabrica: readonly string[] | Readonly<Record<string, string>>,
): string {
  if (Array.isArray(deFabrica)) return deFabrica.includes(valor) ? t(valor) : valor
  const mapa = deFabrica as Readonly<Record<string, string>>
  return Object.hasOwn(mapa, valor) ? t(mapa[valor]) : valor
}

// ── Modo de prueba "pseudo" ───────────────────────────────────────────

const ACENTOS: Record<string, string> = {
  a: 'à', e: 'ë', i: 'ï', o: 'ö', u: 'ü', n: 'ñ', c: 'ç', s: 'š', y: 'ÿ', z: 'ž',
  A: 'Å', E: 'Ë', I: 'Ï', O: 'Ö', U: 'Ü', N: 'Ñ', C: 'Ç', S: 'Š', Y: 'Ÿ', Z: 'Ž',
}

/**
 * "Guardar" → "[Güàrdàr ~]": 35 % más largo y con acentos; respeta las
 * {variables} y las marcas <1>. Lo que se vea sin corchetes no pasó por t().
 */
export function pseudotraducir(texto: string): string {
  // Solo una variable ("{Persona}"): no hay nada que traducir
  if (/^\{\w+\}$/.test(texto)) return texto
  const acentuado = texto
    .split(/(\{[^{}]+\}|<\/?\d+\/?>)/)
    .map((parte, i) => (i % 2 === 1 ? parte : parte.replace(/[a-z]/gi, (letra) => ACENTOS[letra] ?? letra)))
    .join('')
  // Los corchetes y el espacio cuentan como parte del alargamiento
  return `[${acentuado} ${'~'.repeat(Math.max(1, Math.ceil(texto.length * 0.35) - 3))}]`
}
