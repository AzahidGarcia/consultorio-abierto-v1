#!/usr/bin/env node
/**
 * revisa-textos.mjs: revisa los catálogos de web/src/idiomas/.
 *
 *   node scripts/idiomas/revisa-textos.mjs            # todos
 *   node scripts/idiomas/revisa-textos.mjs ja         # uno, con la lista de lo que sobra
 *   node scripts/idiomas/revisa-textos.mjs --ordena   # deja las claves en orden alfabético
 *
 * Cuenta lo que falta (sale en español) y lo que sobra (ya no se usa). Termina
 * con error solo en lo que rompe una pantalla: variables {x}, marcas <1> y
 * formas plurales.
 */
import { existsSync, readFileSync } from 'node:fs'
import { escribirCatalogo, esVariante, extraer, faltantes, IDIOMAS, leerCatalogo, ordenar, revisarCatalogo, TEXTOS, textosJson } from './lib.mjs'

const pedido = process.argv[2]
if (pedido === '--ordena') {
  for (const idioma of IDIOMAS) escribirCatalogo(idioma, ordenar(leerCatalogo(idioma)))
  process.exit()
}
if (pedido && !IDIOMAS.includes(pedido)) {
  console.error(`No conozco "${pedido}". Idiomas: ${IDIOMAS.join(', ')}`)
  process.exit(1)
}

const { textos, problemas } = await extraer()
let mal = problemas.length > 0
for (const p of problemas) console.log(`✗ ${p}`)
if (!existsSync(TEXTOS) || readFileSync(TEXTOS, 'utf8') !== textosJson(textos)) {
  console.log('✗ textos.json no está al día: corre node scripts/idiomas/extrae-textos.mjs')
  mal = true
}

const total = Object.keys(textos).length
for (const idioma of pedido ? [pedido] : IDIOMAS) {
  const catalogo = leerCatalogo(idioma)
  const { errores, sobran } = revisarCatalogo(idioma, catalogo, textos)
  const faltan = Object.keys(faltantes(textos, idioma, catalogo)).length
  console.log(`${idioma.padEnd(6)} faltan ${faltan} de ${total}, sobran ${sobran.length}, errores ${errores.length}${esVariante(idioma) ? ' (variante: lo que falta lo hereda)' : ''}`)
  for (const e of errores) console.log(`   ✗ ${e}`)
  if (pedido) for (const s of sobran) console.log(`   sobra: ${JSON.stringify(s)}`)
  if (errores.length > 0) mal = true
}
process.exitCode = mal ? 1 : 0
