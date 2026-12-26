// Los catálogos de src/idiomas y los textos del código, con las mismas reglas
// que scripts/idiomas: nada visible sin traductor y ninguna traducción que rompa
// una pantalla (variables, marcas <1> y plurales). Que falte traducir no es error.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { extraer, IDIOMAS, leerCatalogo, revisarCatalogo, TEXTOS, textosJson } from '../../scripts/idiomas/lib.mjs'
import { buscarSinTraducir } from '../../scripts/idiomas/sin-traducir.mjs'

const { textos, problemas } = await extraer()

test('todo el texto visible pasa por el traductor', () => {
  assert.deepEqual(buscarSinTraducir(), [])
  assert.deepEqual(problemas, [])
})

test('textos.json está al día (si falla: node scripts/idiomas/extrae-textos.mjs)', () => {
  assert.ok(readFileSync(TEXTOS, 'utf8') === textosJson(textos))
})

test('ningún catálogo rompe variables, marcas ni plurales', () => {
  for (const idioma of IDIOMAS) assert.deepEqual(revisarCatalogo(idioma, leerCatalogo(idioma), textos).errores, [], idioma)
})

test('el revisor encuentra lo que rompe', () => {
  const claves = {
    'Faltan {n} días': { archivos: [] },
    '{n} pago': { archivos: [], plural: '{n} pagos' },
    'Lee el <1>aviso</1>': { archivos: [] },
    'Agregar {persona}': { archivos: [] },
  }
  const errores = (catalogo: Record<string, unknown>, idioma = 'en') => revisarCatalogo(idioma, catalogo, claves).errores.length
  assert.equal(errores({ 'Faltan {n} días': '{m} days' }), 1)
  assert.equal(errores({ '{n} pago': '{n} payment' }), 1)
  assert.equal(errores({ '{n} pago': { other: '{n} payments' } }), 1)
  assert.equal(errores({ '{n} pago': { other: '支払い{n}件' } }, 'ja'), 0)
  assert.equal(errores({ '{n} pago': { one: 'One payment', other: '{n} payments' } }), 0)
  assert.equal(errores({ 'Lee el <1>aviso</1>': 'Read the notice' }), 1)
  // Las palabras del nicho las acomoda cada idioma: se vale cambiarlas o elegir por género
  assert.equal(errores({ 'Agregar {persona}': '{persona:m=Neuer|f=Neue} {Persona}' }, 'de'), 0)
  assert.equal(errores({ 'Agregar {persona}': '{nombre:m=a|f=b}' }), 2)
  assert.deepEqual(revisarCatalogo('en', { 'Ya no se usa': 'x' }, claves).sobran, ['Ya no se usa'])
})
