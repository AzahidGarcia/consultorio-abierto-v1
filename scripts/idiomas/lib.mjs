// Piezas compartidas por extrae-textos, revisa-textos y sin-traducir.
// Leen el código con el analizador de TypeScript (no con expresiones
// regulares): así un texto en varias líneas o con comillas raras no se escapa.
import { createRequire } from 'node:module'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const WEB = path.join(RAIZ, 'web')
// TypeScript ya es dependencia de la web: no se agrega nada nuevo.
export const ts = createRequire(path.join(WEB, 'package.json'))('typescript')

const desdeSrc = (ruta) => import(pathToFileURL(path.join(WEB, 'src', ruta)).href)
const nucleo = await desdeSrc('lib/idiomas/nucleo.ts')
export const { claveDe, IDIOMA_PADRE, PALABRAS_NICHO } = nucleo

export const IDIOMAS = Object.keys(nucleo.IDIOMAS).filter((i) => i !== nucleo.IDIOMA_BASE)
/** Variante regional: su archivo solo trae lo que cambia, así que nada "falta". */
export const esVariante = (idioma) => idioma === 'es-419' || idioma in IDIOMA_PADRE

const CATALOGOS = path.join(WEB, 'src/idiomas')
export const leerCatalogo = (idioma) => JSON.parse(readFileSync(path.join(CATALOGOS, `${idioma}.json`), 'utf8'))
export const escribirCatalogo = (idioma, catalogo) => writeFileSync(path.join(CATALOGOS, `${idioma}.json`), JSON.stringify(catalogo, null, 2) + '\n')
export const TEXTOS = path.join(RAIZ, 'scripts/idiomas/textos.json')

/** Orden alfabético estable, igual en cualquier computadora. */
export const ordenar = (obj) => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))

/** Archivos .ts y .tsx de la web (sin tipos), como rutas relativas a la raíz. */
export function archivosDeCodigo() {
  const lista = []
  const entrar = (carpeta) => {
    for (const e of readdirSync(carpeta, { withFileTypes: true })) {
      const ruta = path.join(carpeta, e.name)
      if (e.isDirectory()) entrar(ruta)
      else if (/\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts')) lista.push(path.relative(RAIZ, ruta).split(path.sep).join('/'))
    }
  }
  entrar(path.join(WEB, 'src'))
  return lista.sort()
}

export function analizar(archivo) {
  const codigo = readFileSync(path.join(RAIZ, archivo), 'utf8')
  return ts.createSourceFile(archivo, codigo, ts.ScriptTarget.Latest, true, archivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
}

export const lineaDe = (sf, nodo) => sf.getLineAndCharacterOfPosition(nodo.getStart(sf)).line + 1

const FUNCIONES = new Set(['t', 'tn', 'marca', 'marcaTexto'])
/** Nombre de la función del traductor que se llama aquí: t(...), idiomas.t(...), marca(...). */
export function traductora(nodo) {
  if (!ts.isCallExpression(nodo)) return null
  const f = nodo.expression
  const nombre = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.name.text : null
  return nombre && FUNCIONES.has(nombre) ? nombre : null
}

/** Textos fijos de un argumento: 'a', cond ? 'a' : 'b', x ?? 'a'. */
export function literales(nodo) {
  if (!nodo) return []
  if (ts.isStringLiteralLike(nodo)) return [nodo.text]
  if (ts.isParenthesizedExpression(nodo) || ts.isAsExpression(nodo)) return literales(nodo.expression)
  if (ts.isConditionalExpression(nodo)) return [...literales(nodo.whenTrue), ...literales(nodo.whenFalse)]
  if (ts.isBinaryExpression(nodo) && ['??', '||'].includes(nodo.operatorToken.getText())) return [...literales(nodo.left), ...literales(nodo.right)]
  return []
}

/** Nombres de las variables de t(texto, { n, fecha: … }). null si no se pueden leer (vienen en una variable). */
function variablesPasadas(nodo) {
  if (!nodo || nodo.getText() === 'undefined') return []
  if (!ts.isObjectLiteralExpression(nodo) || nodo.properties.some(ts.isSpreadAssignment)) return null
  return nodo.properties.map((p) => p.name.getText())
}

/** Una clave que es solo una palabra del nicho ("{Persona}") no se traduce: ya viene traducida. */
const soloPalabras = (texto) => texto.replace(/\{\w+\}/g, '').trim().length === 0 || !/\p{L}/u.test(texto.replace(/\{\w+\}/g, ''))

/**
 * Junta todos los textos: { textos: { clave: { archivos, plural?, palabra? } }, problemas }.
 * Un "problema" es algo que el extractor no puede leer y saldría sin traducir.
 */
export async function extraer() {
  const textos = {}
  const problemas = []
  const anota = (clave, archivo, extra = {}) => {
    const e = (textos[clave] ??= { archivos: [], ...extra })
    if (!e.archivos.includes(archivo)) e.archivos.push(archivo)
  }

  for (const archivo of archivosDeCodigo()) {
    if (archivo.includes('/lib/idiomas/nucleo.ts')) continue
    const sf = analizar(archivo)
    const ver = (n) => {
      const f = traductora(n)
      if (f) {
        const mal = (x) => problemas.push(`${archivo}:${lineaDe(sf, n)} ${x}`)
        const [a, b, c, d, e] = n.arguments
        // Las variables que se pasan deben ser las que pide la frase (y no pisar las del nicho)
        const pasadas = variablesPasadas(f === 'tn' ? d : b)
        if (f === 't' || f === 'tn') {
          const frases = f === 'tn' ? [...literales(b), ...literales(c)] : literales(a)
          for (const nombre of pasadas ?? []) if (PALABRAS_NICHO.includes(nombre)) mal(`{${nombre}} ya es una palabra del nicho: usa otro nombre.`)
          for (const [, nombre] of frases.join(' ').matchAll(/\{(\w+)\}/g)) {
            if (pasadas && !pasadas.includes(nombre) && !PALABRAS_NICHO.includes(nombre) && !(f === 'tn' && nombre === 'n')) mal(`falta pasar la variable {${nombre}}.`)
          }
        }
        if (f === 'tn') {
          const [uno, muchos] = [literales(b), literales(c)]
          if (uno.length === 1 && muchos.length === 1) anota(claveDe(uno[0], literales(e)[0]), archivo, { plural: muchos[0] })
          else mal('tn() necesita los dos textos escritos ahí mismo.')
        } else {
          const contexto = f === 't' ? literales(c)[0] : undefined
          for (const texto of literales(a)) if (!soloPalabras(texto)) anota(claveDe(texto, contexto), archivo)
          if (a && (ts.isTemplateExpression(a) || (ts.isBinaryExpression(a) && a.operatorToken.getText() === '+'))) {
            mal(`${f}() con un texto armado: escribe la frase completa con {variables}.`)
          }
        }
      }
      ts.forEachChild(n, ver)
    }
    ver(sf)
  }

  // Los presets del nicho son listas de textos: se leen del propio módulo.
  const { PRESETS, fraseInicio, fraseInicioCorta } = await desdeSrc('config/nichos.ts')
  const NICHOS = 'web/src/config/nichos.ts'
  for (const preset of Object.values(PRESETS)) {
    for (const valor of Object.values(preset.terminos)) {
      if (typeof valor === 'string') continue
      anota(claveDe(valor.singular, 'nicho'), NICHOS, { palabra: true })
      anota(claveDe(valor.plural, 'nicho'), NICHOS, { palabra: true })
      anota(claveDe(valor.singular, 'género'), NICHOS, { palabra: true })
    }
    const { servicio, proceso, ...etiquetas } = preset.terminos
    const { accionAlta, ...estados } = preset.estados
    for (const palabra of [servicio, proceso, accionAlta]) {
      anota(claveDe(palabra, 'nicho'), NICHOS, { palabra: true })
      anota(claveDe(palabra, 'género'), NICHOS, { palabra: true })
    }
    const { heroTitulo, heroResaltado, heroCierre, servicios, misionPuntos, ...sitio } = preset.sitio
    const sueltos = [
      preset.nombre, preset.descripcion, ...Object.values(etiquetas).filter((v) => typeof v === 'string'),
      ...Object.values(estados), ...Object.values(sitio), ...misionPuntos, fraseInicio(preset), fraseInicioCorta(preset),
      ...servicios.flatMap((s) => [s.titulo, s.desc]),
    ]
    for (const texto of sueltos) anota(texto, NICHOS)
  }
  return { textos: ordenar(textos), problemas }
}

/** Contenido de textos.json. */
export const textosJson = (textos) => JSON.stringify(textos, null, 2) + '\n'

/** Formas plurales que usa un idioma: ['one', 'other'] en inglés, solo ['other'] en japonés. */
export function formasPlurales(idioma) {
  // "many" (portugués y español) solo se usa desde un millón: no se pide
  return new Intl.PluralRules(idioma).resolvedOptions().pluralCategories.filter((f) => f !== 'many')
}

/** Idiomas cuyas palabras no tienen género gramatical: no se les pide. */
const SIN_GENERO = new Set(['en', 'en-GB', 'zh-CN', 'ja'])

/** Lo que falta traducir, listo para llenarse: textos vacíos y, en plurales, cada forma vacía. */
export function faltantes(textos, idioma, catalogo) {
  const salida = {}
  for (const [clave, { plural }] of Object.entries(textos)) {
    if (catalogo[clave] || (clave.endsWith('||género') && SIN_GENERO.has(idioma))) continue
    salida[clave] = plural ? Object.fromEntries(formasPlurales(idioma).map((f) => [f, ''])) : ''
  }
  return salida
}

const marcasDe = (texto) => (texto.match(/<\/?\d+\/?>/g) ?? []).sort().join(' ')
/** Variables que hay que llenar desde el código. Las del nicho se llenan solas y cada idioma usa las que necesite. */
const variablesDe = (texto) => {
  const nombres = [...texto.matchAll(/\{(\w+)(?::[^{}]*)?\}/g)].map((m) => m[1])
  return [...new Set(nombres)].filter((n) => !PALABRAS_NICHO.includes(n)).sort().join(' ')
}

/** Errores de un catálogo (lo que rompería una pantalla) y claves que ya no se usan. */
export function revisarCatalogo(idioma, catalogo, textos) {
  const errores = []
  const sobran = []
  for (const [clave, traduccion] of Object.entries(catalogo)) {
    const original = textos[clave]
    if (!original) { sobran.push(clave); continue }
    if (traduccion === '') continue // cuenta como faltante
    const mal = (que) => errores.push(`${JSON.stringify(clave)}: ${que}`)
    if (Boolean(original.plural) !== (typeof traduccion === 'object')) {
      mal(original.plural ? 'necesita formas plurales' : 'debe ser un solo texto')
      continue
    }
    if (clave.endsWith('||género')) {
      if (!['m', 'f', 'n'].includes(traduccion)) mal('el género es m, f o n')
      continue
    }
    const formas = original.plural ? traduccion : { texto: traduccion }
    if (original.plural) {
      const necesarias = formasPlurales(idioma)
      for (const f of necesarias) if (!formas[f]) mal(`falta la forma "${f}"`)
      for (const f of Object.keys(formas)) if (f !== 'many' && !necesarias.includes(f)) mal(`la forma "${f}" no existe en ${idioma}`)
    }
    const español = original.plural ?? clave.split('||')[0]
    for (const [forma, texto] of Object.entries(formas)) {
      if (!texto) continue
      const [hay, debe] = [variablesDe(texto), variablesDe(español)]
      // En singular se vale escribir "un pago" sin {n}
      const sinN = debe.split(' ').filter((v) => v !== 'n').join(' ')
      if (hay !== debe && !(forma === 'one' && hay === sinN)) mal(`variables "${hay}", se esperaban "${debe}"`)
      if (marcasDe(texto) !== marcasDe(español)) mal('las marcas <1>…</1> no coinciden')
      for (const [, nombre] of texto.matchAll(/\{(\w+):/g)) if (!PALABRAS_NICHO.includes(nombre)) mal(`{${nombre}:…} solo sirve con palabras del nicho`)
    }
  }
  return { errores, sobran }
}
