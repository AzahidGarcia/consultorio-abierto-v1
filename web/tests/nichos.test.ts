// Pruebas de los presets de nicho (src/config/nichos.ts): que la elección por
// variable de entorno caiga en "generico" cuando debe, y que cada preset tenga
// todo lo que las pantallas esperan.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PRESETS, NICHOS, elegirNicho } from '../src/config/nichos.ts'

test('sin valor o con valor desconocido se usa "generico"', () => {
  assert.equal(elegirNicho(undefined).id, 'generico')
  assert.equal(elegirNicho('').id, 'generico')
  assert.equal(elegirNicho('no-existe').id, 'generico')
  // Propiedades heredadas de Object no deben pasar como nicho válido
  assert.equal(elegirNicho('toString').id, 'generico')
})

test('elige el preset pedido', () => {
  assert.equal(elegirNicho('tutorias').terminos.sesion.singular, 'clase')
  assert.equal(elegirNicho(' nutricion ').terminos.profesional.singular, 'especialista')
})

test('la lista NICHOS tiene un renglón por preset', () => {
  assert.equal(NICHOS.length, Object.keys(PRESETS).length)
})

test('cada preset trae términos, estados y textos del sitio completos', () => {
  for (const nicho of Object.values(PRESETS)) {
    const t = nicho.terminos
    for (const termino of [t.persona, t.profesional, t.sesion, t.sala, t.organizacion, t.nota, t.expediente]) {
      assert.ok(termino.singular && termino.plural, `${nicho.id}: término incompleto`)
      // La forma con mayúscula debe ser la misma palabra
      assert.equal(termino.Singular.toLowerCase(), termino.singular.toLowerCase())
    }
    for (const texto of [t.servicio, t.proceso, t.motivo, t.credencial, t.tituloProfesionales, t.todas, t.bienvenida]) {
      assert.ok(texto.trim().length > 0, `${nicho.id}: texto vacío`)
    }
    for (const estado of Object.values(nicho.estados)) {
      assert.ok(estado.trim().length > 0, `${nicho.id}: estado vacío`)
    }
    assert.equal(nicho.sitio.misionPuntos.length, 3, `${nicho.id}: deben ser 3 puntos de misión`)
    assert.ok(nicho.sitio.servicios.length >= 1 && nicho.sitio.servicios.length <= 6, `${nicho.id}: 1 a 6 servicios`)
    assert.ok(nicho.sugerido.duracionSesionMin > 0)
  }
})

test('los textos de los presets no usan guion largo', () => {
  assert.ok(!JSON.stringify(PRESETS).includes('\u2014'))
})
