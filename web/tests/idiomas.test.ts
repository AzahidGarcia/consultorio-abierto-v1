// Pruebas del traductor (src/lib/idiomas): lo que falta cae a español, las
// variables, los plurales, las variantes regionales, las palabras del nicho y
// que la moneda y la zona horaria no cambien con el idioma.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  crearTraductor, elegirIdioma, esIdioma, esIdiomaGuardable, IDIOMAS, juntarCatalogos, pseudotraducir, traducirSiEsDeFabrica,
} from '../src/lib/idiomas/nucleo.ts'
import { crearFormatos } from '../src/lib/idiomas/formatos.ts'
import { elegirNicho, PRESETS } from '../src/config/nichos.ts'

const EN = {
  'Guardar cambios': 'Save changes',
  'Faltan {n} días': '{n} days left',
  'Abierto||estado de la cuenta': 'Active',
  '{n} pago': { one: '{n} payment', other: '{n} payments' },
  'Agregar {persona}': 'Add {persona}',
  'Sin {personas}': 'No {personas}',
  'paciente||nicho': 'patient',
  'pacientes||nicho': 'patients',
}

test('traduce, y si falta la traducción sale el español', () => {
  const { t } = crearTraductor('en', { ...EN, Cancelar: '' })
  assert.equal(t('Guardar cambios'), 'Save changes')
  assert.equal(t('Eliminar'), 'Eliminar')
  assert.equal(t('Cancelar'), 'Cancelar') // vacío cuenta como faltante
  assert.equal(t('toString'), 'toString') // nada heredado de Object
})

test('variables: se llenan todas y una que no llegó se deja a la vista', () => {
  const { t } = crearTraductor('en', EN)
  assert.equal(t('Faltan {n} días', { n: 3 }), '3 days left')
  assert.equal(t('{a} y {a} y {b}', { a: 0 }), '0 y 0 y {b}')
  // Un valor escrito por la gente con llaves no se vuelve a interpretar
  assert.equal(t('Hola {nombre}', { nombre: '{persona} $& $1' }), 'Hola {persona} $& $1')
})

test('mismo texto con otro sentido usa el contexto', () => {
  const { t } = crearTraductor('en', EN)
  assert.equal(t('Abierto', undefined, 'estado de la cuenta'), 'Active')
  assert.equal(t('Abierto'), 'Abierto')
})

test('plurales: español, inglés y japonés (una sola forma)', () => {
  const es = crearTraductor('es-MX')
  assert.deepEqual([0, 1, 2].map((n) => es.tn(n, '{n} pago', '{n} pagos')), ['0 pagos', '1 pago', '2 pagos'])
  const en = crearTraductor('en', EN)
  assert.deepEqual([0, 1, 2].map((n) => en.tn(n, '{n} pago', '{n} pagos')), ['0 payments', '1 payment', '2 payments'])
  const ja = crearTraductor('ja', { '{n} pago': { other: '支払い{n}件' } })
  assert.equal(ja.tn(1, '{n} pago', '{n} pagos'), '支払い1件')
})

test('variante regional: pt-PT gana, luego pt-BR, luego español', () => {
  const { t } = crearTraductor('pt-PT', juntarCatalogos({ Usuario: 'Usuário', Pantalla: 'Tela' }, { Pantalla: 'Ecrã', Usuario: '' }))
  assert.deepEqual([t('Pantalla'), t('Usuario'), t('Guardar')], ['Ecrã', 'Usuário', 'Guardar'])
})

test('palabras del nicho: entran traducidas, con plural y mayúscula', () => {
  const psicologia = elegirNicho('psicologia')
  assert.equal(crearTraductor('es-MX', {}, psicologia).t('{Persona}: agregar {personas}'), 'Paciente: agregar pacientes')
  const en = crearTraductor('en', EN, psicologia)
  assert.equal(en.t('Agregar {persona}'), 'Add patient')
  assert.equal(en.t('Sin {personas}'), 'No patients')
  assert.equal(en.t('{Personas}'), 'Patients')
  // Sin traducción de la palabra, sale la del nicho en español
  assert.equal(crearTraductor('en', EN, elegirNicho('tutorias')).t('Agregar {persona}'), 'Add estudiante')
})

test('palabras del nicho: la frase se acomoda al género de cada idioma', () => {
  const de = {
    'Sin {persona} a cargo': '{persona:m=Kein|f=Keine|n=Kein} {persona} zugewiesen',
    'terapeuta||nicho': 'Fachkraft', 'terapeuta||género': 'f',
    'paciente||nicho': 'Patient', 'paciente||género': 'm',
  }
  assert.equal(crearTraductor('de', de, elegirNicho('psicologia')).t('Sin {persona} a cargo'), 'Kein Patient zugewiesen')
  const otra = { ...de, 'paciente||nicho': 'Person', 'paciente||género': 'f' }
  assert.equal(crearTraductor('de', otra, elegirNicho('psicologia')).t('Sin {persona} a cargo'), 'Keine Person zugewiesen')
})

test('ningún nicho deja una variable sin llenar', () => {
  for (const nicho of Object.values(PRESETS)) {
    const { t } = crearTraductor('es-MX', {}, nicho)
    const frase = t('{persona} {profesional} {sesion} {sala} {organizacion} {nota} {expediente} {servicio} {proceso} {accionAlta} {estadoAlta} {tituloProfesionales}')
    assert.doesNotMatch(frase, /[{}]|undefined/, nicho.id)
  }
})

test('dinero y horas: cambia cómo se escriben, nunca la moneda ni la zona horaria', () => {
  const en = (idioma: 'es-MX' | 'en' | 'de' | 'ja') => crearFormatos(crearTraductor(idioma))
  assert.equal(en('es-MX').formatMxn(1500), '$1,500')
  for (const idioma of ['en', 'de', 'ja'] as const) {
    assert.match(en(idioma).formatMxn(1500), /MX\$/, idioma) // pesos mexicanos, no dólares, euros ni yenes
    assert.match(en(idioma).formatMxn(1500), /1[.,]500/, idioma)
  }
  // 23:30 UTC son las 17:30 en la Ciudad de México, en cualquier idioma
  assert.match(en('de').formatTime('2026-03-05T23:30:00Z'), /17:30/)
  assert.match(en('en').formatTime('2026-03-05T23:30:00Z'), /05:30\sPM/)
  assert.match(en('de').formatDate('2026-03-06T03:00:00Z'), /05/) // todavía es día 5 en México
  assert.equal(en('es-MX').formatDate(null), '—')
  assert.equal(en('de').formatNumero(1.25, 2), '1,25')
})

test('qué idioma se usa: cookie, instalación, español', () => {
  assert.equal(elegirIdioma('de', 'en'), 'de')
  assert.equal(elegirIdioma(undefined, ' en '), 'en')
  assert.equal(elegirIdioma('xx', 'yy'), 'es-MX')
  assert.equal(elegirIdioma(undefined), 'es-MX')
  assert.equal(esIdioma('toString'), false)
})

test('qué idioma se usa: el primer candidato válido, en orden', () => {
  // cookie (ya trae el de la cuenta) → idioma general → IDIOMA_POR_DEFECTO
  assert.equal(elegirIdioma('ja', 'de', 'en'), 'ja')
  assert.equal(elegirIdioma(undefined, 'de', 'en'), 'de')
  assert.equal(elegirIdioma('', null, ' pt-BR '), 'pt-BR')
  assert.equal(elegirIdioma('xx', 'toString', 'yy'), 'es-MX')
  assert.equal(elegirIdioma(), 'es-MX')
})

test('se guarda en la base solo un idioma real (sin pseudo)', () => {
  assert.equal(esIdiomaGuardable('en-GB'), true)
  assert.equal(esIdiomaGuardable('pseudo'), false)
  assert.equal(esIdiomaGuardable('toString'), false)
  assert.equal(esIdiomaGuardable(null), false)
})

test('la lista del CHECK de profiles.idioma (migración 052) es la de IDIOMAS', () => {
  // Si agregas un idioma a IDIOMAS, amplía el CHECK con una migración nueva
  const sql = readFileSync(new URL('../../supabase/migrations/052_idioma_por_usuario.sql', import.meta.url), 'utf8')
  const lista = sql.match(/CHECK \(idioma IN \(([^)]*)\)\)/)
  assert.ok(lista, 'no se encontró el CHECK de idioma en la migración 052')
  const enSql = lista[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).sort()
  assert.deepEqual(enSql, Object.keys(IDIOMAS).sort())
})

test('valores guardados: se traduce solo lo que trae el sistema', () => {
  const { t } = crearTraductor('en', { Lunes: 'Monday' })
  assert.equal(traducirSiEsDeFabrica(t, 'Lunes', ['Lunes']), 'Monday')
  assert.equal(traducirSiEsDeFabrica(t, 'Lunes', []), 'Lunes')
})

test('valores guardados con mapa: el texto viejo de la base se pinta con la frase nueva', () => {
  // La base guarda "Terapeuta en efectivo (%)"; se pinta con la palabra del nicho activo
  const mapa = { 'Terapeuta en efectivo (%)': '{Profesional} en efectivo (%)' }
  const es = crearTraductor('es-MX', {}, elegirNicho('tutorias'))
  assert.equal(traducirSiEsDeFabrica(es.t, 'Terapeuta en efectivo (%)', mapa), 'Docente en efectivo (%)')
  assert.equal(traducirSiEsDeFabrica(es.t, 'Lo que escribió alguien', mapa), 'Lo que escribió alguien')
  const psicologia = crearTraductor('es-MX', {}, elegirNicho('psicologia'))
  assert.equal(traducirSiEsDeFabrica(psicologia.t, 'Terapeuta en efectivo (%)', mapa), 'Terapeuta en efectivo (%)')
})

test('pseudo: más largo y con acentos, sin tocar variables ni marcas', () => {
  const texto = pseudotraducir('Lee el <1>aviso</1> de {nombre} antes de seguir')
  assert.ok(texto.includes('{nombre}') && texto.includes('<1>') && texto.includes('</1>'))
  assert.ok(texto.startsWith('[') && texto.length >= 47 * 1.3)
  assert.equal(pseudotraducir('{Persona}'), '{Persona}')
})
