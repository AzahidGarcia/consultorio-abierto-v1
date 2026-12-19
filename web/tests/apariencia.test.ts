// Pruebas de la apariencia: que un dato raro en la base nunca rompa el sistema
// y que cada tema se lea bien. Corre con:  npm test  (desde web/)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizarApariencia, cssApariencia, contraste, esOscuro,
  APARIENCIA_POR_DEFECTO, TEMAS, SECCION_IDS, FUENTES,
} from '../src/config/apariencia.ts'

test('sin datos se usa el tema por defecto', () => {
  assert.deepEqual(normalizarApariencia(null), APARIENCIA_POR_DEFECTO)
  assert.deepEqual(normalizarApariencia(42), APARIENCIA_POR_DEFECTO)
})

test('cada tema predefinido ya es válido tal cual', () => {
  for (const t of TEMAS) assert.deepEqual(normalizarApariencia(t.apariencia), t.apariencia, t.id)
})

test('un color mal escrito no entra y no puede meter CSS', () => {
  const a = normalizarApariencia({ colores: { acento: '#000000;}body{display:none', texto: '#123456' } })
  assert.equal(a.colores.acento, APARIENCIA_POR_DEFECTO.colores.acento)
  assert.equal(a.colores.texto, '#123456')
  assert.ok(!cssApariencia(a).includes('display:none'))
})

test('una fuente que no existe se cambia por la del tema por defecto', () => {
  const a = normalizarApariencia({ fuentes: { titulos: 'papyrus', texto: 'lora' } })
  assert.equal(a.fuentes.titulos, APARIENCIA_POR_DEFECTO.fuentes.titulos)
  assert.equal(a.fuentes.texto, 'lora')
})

test('el inicio conserva el orden, quita repetidas y agrega las que falten', () => {
  const a = normalizarApariencia({ inicio: [{ id: 'pasos', visible: false }, { id: 'pasos' }, { id: 'otra' }, { id: 'hero' }] })
  assert.deepEqual(a.inicio.map(s => s.id), ['pasos', 'hero', 'mision', 'servicios', 'donantes'])
  assert.equal(a.inicio[0].visible, false)
  assert.equal(a.inicio.length, SECCION_IDS.length)
})

test('las variables usan la fuente elegida y el esquema según el fondo', () => {
  const css = cssApariencia(normalizarApariencia({ fuentes: { titulos: 'fraunces', texto: 'inter' } }))
  assert.ok(css.includes(`--fuente-titulos:var(${FUENTES.fraunces.variable})`))
  assert.ok(css.includes('--esquema:light'))
  const noche = TEMAS.find(t => t.id === 'noche')!.apariencia
  assert.equal(esOscuro(noche), true)
  assert.ok(cssApariencia(noche).includes('--esquema:dark'))
})

test('cada tema se lee bien (WCAG AA: 4.5 a 1)', () => {
  assert.equal(contraste('#000000', '#FFFFFF'), 21)
  for (const { id, apariencia: { colores: c } } of TEMAS) {
    assert.ok(contraste(c.texto, c.fondo) >= 4.5, `texto sobre fondo en ${id}`)
    assert.ok(contraste(c.texto, c.superficie) >= 4.5, `texto sobre tarjetas en ${id}`)
    // Los botones principales escriben con el color de fondo sobre el acento
    assert.ok(contraste(c.fondo, c.acento) >= 4.5, `botones en ${id}`)
    assert.ok(contraste(c.secundario, c.superficie) >= 4.5, `texto secundario en ${id}`)
  }
})
