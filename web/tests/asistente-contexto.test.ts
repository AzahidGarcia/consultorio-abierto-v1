// Pruebas del contexto del asistente por rol (src/lib/asistente/contexto.ts):
// que el modelo solo reciba la guía de las pantallas que esa cuenta puede abrir.
// Corre con:  npm test  (desde web/).
//
// contexto.ts usa el atajo "@/..." de Next y la ayuda real del sistema
// (src/lib/help-content.ts). Node no entiende "@/" por sí solo, así que abajo
// se registra un traductor mínimo de rutas solo para este archivo de prueba
// (cada archivo de prueba corre en su propio proceso).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as modulo from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

type Resolver = (especificador: string, contexto: { parentURL?: string }, siguiente: (e: string, c: unknown) => unknown) => unknown
// registerHooks existe desde Node 22.15 (el CI usa Node 22); los tipos de @types/node 20 aún no lo traen
const { registerHooks } = modulo as unknown as { registerHooks: (ganchos: { resolve: Resolver }) => void }

const SRC = new URL('../src/', import.meta.url)
registerHooks({
  resolve(especificador, contexto, siguiente) {
    let ruta = especificador
    if (ruta.startsWith('@/')) ruta = new URL(ruta.slice(2), SRC).href
    else if (ruta.startsWith('.') && contexto.parentURL) ruta = new URL(ruta, contexto.parentURL).href
    // Next permite importar sin extensión; node necesita el ".ts"
    if (ruta.startsWith('file:') && !/\.[cm]?[jt]sx?$/.test(ruta)) {
      for (const ext of ['.ts', '.tsx']) {
        if (existsSync(fileURLToPath(ruta + ext))) {
          ruta += ext
          break
        }
      }
    }
    return siguiente(ruta, contexto)
  },
})

// Se importan después de registrar el traductor
const { contextoAsistente } = await import('../src/lib/asistente/contexto.ts')
const { instruccionesSistema } = await import('../src/lib/asistente/nucleo.ts')

const rutasDe = (c: { secciones?: Array<{ ruta: string }> }) => (c.secciones ?? []).map((s) => s.ruta)

test('coordinación recibe todo /admin, incluidas Configuración, Usuarios y Apariencia', () => {
  const rutas = rutasDe(contextoAsistente('superadmin', '/admin/pagos'))
  for (const r of ['/admin/configuracion', '/admin/usuarios', '/admin/apariencia', '/admin/pagos']) assert.ok(rutas.includes(r), r)
  assert.ok(!rutas.some((r) => r.startsWith('/terapeuta')))
})

test('profesional (admin) no recibe nada de /admin, aunque esté o diga estar ahí', () => {
  const c = contextoAsistente('admin', '/admin/usuarios')
  const rutas = rutasDe(c)
  assert.ok(rutas.length > 0)
  assert.ok(rutas.every((r) => r.startsWith('/terapeuta')), rutas.join(', '))
  // La ruta ajena que mandó el navegador se ignora
  assert.equal(c.ruta, null)
  assert.equal(c.pantalla, null)
  const sistema = instruccionesSistema(c)
  assert.ok(!sistema.includes('/admin'), 'las instrucciones no mencionan /admin')
  assert.match(sistema, /no está disponible para su cuenta/)
})

test('solo lectura recibe solo reportes', () => {
  const c = contextoAsistente('readonly', '/admin/configuracion')
  assert.deepEqual(rutasDe(c), ['/admin/reportes'])
  assert.equal(c.ruta, null)
  const sistema = instruccionesSistema(c)
  for (const r of ['/admin/configuracion', '/admin/usuarios', '/admin/pagos', '/admin/dashboard', '/admin/apariencia']) {
    assert.ok(!sistema.includes(r), r)
  }
  // En su propia pantalla sí recibe la ayuda
  assert.ok(contextoAsistente('readonly', '/admin/reportes').pantalla)
})

test('calendario recibe solo /calendario', () => {
  const c = contextoAsistente('calendar', '/admin/pagos')
  assert.deepEqual(rutasDe(c), ['/calendario'])
  assert.equal(c.ruta, null)
  assert.ok(!instruccionesSistema(c).includes('/admin'))
  assert.equal(contextoAsistente('calendar', '/calendario').ruta, '/calendario')
})
