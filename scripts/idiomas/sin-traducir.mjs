#!/usr/bin/env node
/**
 * sin-traducir.mjs: busca texto visible que no pasa por el traductor.
 *
 *   node scripts/idiomas/sin-traducir.mjs     # termina con error si encuentra algo
 *
 * Revisa en web/src: texto escrito directo en JSX, atributos que se leen
 * (label, title, aria-label...), cualquier otro texto fijo que parezca frase o
 * etiqueta y el idioma fijo 'es-MX'. No cuentan los registros técnicos
 * (console.*, new Error) ni los comentarios.
 */
import { pathToFileURL } from 'node:url'
import { analizar, archivosDeCodigo, lineaDe, traductora, ts } from './lib.mjs'

// Excepciones, cada una con su razón. Agrega otra solo si de verdad no se traduce.
const NO_SE_TRADUCEN = new Set([
  // Fuentes tipográficas y proveedores: nombres propios
  'Plus Jakarta Sans', 'Inter', 'Manrope', 'Space Grotesk', 'Fraunces', 'DM Serif Display', 'Lora', 'Stripe', 'Mercado Pago',
])
const EXCEPCIONES_POR_ARCHIVO = {
  // Cada idioma con su nombre en su propio idioma, y el contexto "género" del catálogo
  'lib/idiomas/nucleo.ts': [/./],
  // Modo de prueba (solo en desarrollo)
  'components/shared/selector-idioma.tsx': [/^pseudo$/],
  // Datos de ejemplo que cada organización cambia por los suyos (variables NEXT_PUBLIC_*)
  'config/site.ts': [/^(Consultorio Abierto|Tu Organización|Tu ciudad|Domicilio de tu organización|Nombre del banco|sí)$/],
  // Instrucciones para el modelo de IA: no las ve nadie (se le pide responder en el idioma de la pantalla)
  'lib/asistente/nucleo.ts': [/^(Eres el asistente|Ayudas al equipo|Reglas:|- |español$|Seguridad \(|La persona que pregunta|Está en la pantalla|Ayuda de esa pantalla|Secciones del panel|Bearer )/],
  'lib/asistente/contexto.ts': [/^(coordinación \(|solo lectura \(|solo calendario \(|… \(portal)/],
  // Motivos técnicos que solo salen en el registro del servidor
  'lib/pagos-en-linea/firmas.ts': [/./],
  'lib/pagos-en-linea/index.ts': [/^\[pagos\]/],
  'app/api/asistente/route.ts': [/^tardó más de 30 s$/],
  // Mensaje interno de validación: a la persona le llega "Datos inválidos."
  'app/api/approvals/[id]/route.ts': [/^reviewer_notes must be/],
  // Nombre interno del ajuste que se guarda en la base; no se muestra en Configuración
  'app/api/apariencia/route.ts': [/^(Apariencia del sitio|Colores, fuentes y secciones)/],
  // Igual: nombre interno de la llave idioma_general (la tarjeta de Configuración usa su propio texto)
  'app/api/system-config/route.ts': [/^(Idioma general de la plataforma|Idioma de quien no ha elegido uno)/],
}

const ATRIBUTOS = new Set(['aria-label', 'title', 'placeholder', 'alt', 'label', 'etiqueta', 'titulo', 'ayuda', 'description', 'helper', 'message', 'confirmLabel', 'cancelLabel'])
const ATRIBUTOS_TECNICOS = new Set(['className', 'href', 'src', 'd', 'viewBox', 'id', 'key', 'name', 'type', 'autoComplete', 'data-testid', 'style', 'rel', 'accept', 'strokeDasharray', 'content'])
// Funciones cuyo texto es para la máquina, no para la pantalla
const LLAMADAS_TECNICAS = /^(cn|clsx|select|includes|startsWith|endsWith|test|fetch|get|set|has|append|eq|neq|or|not|order|rpc|from|split|join|replace|createContext|querySelector|addEventListener|getItem|setItem|enum|regex|revisarLimite)$/
const HAY_PALABRA = /\p{L}{2,}/u
const PARECE_TEXTO = /^[^\p{L}]*\p{Lu}\p{Ll}+|\p{L}{2,}[,.:;?!)…]* +[(¿¡"]*\p{L}{2,}|[áéíóúñ¿¡]/u

function esTecnico(texto) {
  return /^\d+px |var\(--|cubic-bezier|color-mix|filename=/.test(texto)                // CSS y cabeceras
    || /^(https?:|mailto:|tel:|\/|#|--|\.|@)/.test(texto)
    || /^[\w-]+\/[\w.+*-]+/.test(texto)                              // rutas y tipos MIME
    || /(^|[ :])-?(text|bg|border|px|py|pt|pb|mt|mb|ml|mr|w|h|flex|grid|rounded|gap|hover|from|to|p|m|min|max|inline|absolute|relative|fixed|animate|shadow|opacity|ring|space|items|justify)(-|:| flex| inset)/.test(texto) // clases
    || /^[A-Z][A-Za-z]*(-[A-Z]?\w+)+$/.test(texto)                   // cabeceras HTTP
    || /^[A-Z]\w*[A-Z]\w*$|^[A-Z][a-z]+\/|^[a-z_]+(, ?[a-z_:()*!.]+)+/.test(texto) // nombres de componentes y columnas SQL
}

/** ¿Está dentro de t(), de un registro técnico o de algo que no se pinta? */
function estaCubierto(nodo) {
  for (let hijo = nodo, n = nodo.parent; n; hijo = n, n = n.parent) {
    if (ts.isCallExpression(n) && n.arguments.includes(hijo)) {
      if (traductora(n)) return true
      const f = n.expression
      if (f.getText().startsWith('console.')) return true
      const nombre = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.name.text : ''
      if (LLAMADAS_TECNICAS.test(nombre)) return true
    }
    if (ts.isNewExpression(n) && /Error$/.test(n.expression.getText())) return true
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isTypeNode(n)) return true
    if (ts.isJsxAttribute(n)) return ATRIBUTOS_TECNICOS.has(n.name.getText())
    if (ts.isCaseClause(n) && n.expression === hijo) return true
    if (ts.isElementAccessExpression(n) && n.argumentExpression === hijo) return true
    if (ts.isBinaryExpression(n) && /^[!=]==?$/.test(n.operatorToken.getText())) return true
    if (ts.isPropertyAssignment(n) && n.name === hijo) return true
    if (ts.isPropertyAssignment(n) && n.name.getText() === 'className') return true
    if (ts.isBinaryExpression(n) && n.left.getText().endsWith('.displayName')) return true
    if (ts.isExpressionStatement(n) && hijo === nodo) return true // 'use client'
    if (ts.isFunctionLike(n) || ts.isJsxElement(n)) return false
  }
  return false
}

export function buscarSinTraducir() {
  const hallazgos = []
  for (const archivo of archivosDeCodigo()) {
    if (archivo.endsWith('config/nichos.ts')) continue // lo lee el extractor directo de sus listas
    const sf = analizar(archivo)
    const permitidas = EXCEPCIONES_POR_ARCHIVO[archivo.replace('web/src/', '')] ?? []

    const revisar = (nodo, texto, siempre) => {
      const limpio = texto.replace(/\s+/g, ' ').trim()
      if (!HAY_PALABRA.test(limpio) || NO_SE_TRADUCEN.has(limpio) || permitidas.some((r) => r.test(limpio))) return
      if (!siempre && (!PARECE_TEXTO.test(limpio) || esTecnico(limpio))) return
      hallazgos.push({ archivo, linea: lineaDe(sf, nodo), texto: limpio })
    }
    const atributoDe = (nodo) => {
      const n = ts.isJsxExpression(nodo.parent) ? nodo.parent.parent : nodo.parent
      return ts.isJsxAttribute(n) ? n.name.getText() : ''
    }
    const ver = (nodo) => {
      if (ts.isJsxText(nodo)) revisar(nodo, nodo.text, true)
      else if (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo)) {
        if (nodo.text === 'es-MX' && !archivo.endsWith('idiomas/nucleo.ts')) revisar(nodo, 'idioma fijo es-MX', true)
        else if (!estaCubierto(nodo)) revisar(nodo, nodo.text, ATRIBUTOS.has(atributoDe(nodo)))
      } else if (ts.isTemplateExpression(nodo) && !estaCubierto(nodo)) {
        revisar(nodo, nodo.head.text + nodo.templateSpans.map((s) => `…${s.literal.text}`).join(''), ATRIBUTOS.has(atributoDe(nodo)))
      }
      ts.forEachChild(nodo, ver)
    }
    ver(sf)
  }
  return hallazgos
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const hallazgos = buscarSinTraducir()
  for (const h of hallazgos) console.log(`${h.archivo}:${h.linea}  ${h.texto}`)
  console.log(hallazgos.length ? `\n${hallazgos.length} textos sin traducir.` : 'Todo el texto visible pasa por el traductor.')
  process.exitCode = hallazgos.length ? 1 : 0
}
