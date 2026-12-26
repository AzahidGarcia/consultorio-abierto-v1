#!/usr/bin/env node
/**
 * extrae-textos.mjs: junta todos los textos de la web que pasan por el traductor.
 *
 *   node scripts/idiomas/extrae-textos.mjs               # escribe scripts/idiomas/textos.json
 *   node scripts/idiomas/extrae-textos.mjs --faltan ja   # imprime (JSON) lo que falta traducir al japonés
 *
 * Lo que imprime --faltan se llena y se guarda en web/src/idiomas/<LANG>.json.
 * Cómo se juntan los textos: extraer(), en lib.mjs.
 */
import { writeFileSync } from 'node:fs'
import { extraer, faltantes, IDIOMAS, leerCatalogo, TEXTOS, textosJson } from './lib.mjs'

const { textos, problemas } = await extraer()
for (const p of problemas) console.error(`✗ ${p}`)

const i = process.argv.indexOf('--faltan')
if (i > 0) {
  const idioma = process.argv[i + 1]
  if (!IDIOMAS.includes(idioma)) {
    console.error(`Di qué idioma: ${IDIOMAS.join(', ')}`)
    process.exit(1)
  }
  console.log(JSON.stringify(faltantes(textos, idioma, leerCatalogo(idioma)), null, 2))
} else {
  writeFileSync(TEXTOS, textosJson(textos))
  console.log(`${Object.keys(textos).length} textos en scripts/idiomas/textos.json`)
}
process.exitCode = problemas.length ? 1 : 0
