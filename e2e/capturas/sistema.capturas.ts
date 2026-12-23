// Capturas del sistema funcionando, con los datos de ejemplo de
// supabase/seed.sql + scripts/manuales/datos-demo.sql (nombres inventados).
import { test, expect, type Page } from '@playwright/test'
import { foto, esCelular, iniciarSesion } from './ayuda'
import { rest } from '../pruebas/ayuda'

// Primera persona asignada a la terapeuta de ejemplo (Lucía, de supabase/seed.sql)
const FICHA = '631c7c0b-bb5f-439c-ad0f-854cd752bbef'

async function salir(page: Page) {
  await page.context().clearCookies()
}

test('sitio público', async ({ page }, info) => {
  await page.goto('/')
  await foto(page, info, 'publico-inicio')
  if (esCelular(info)) {
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await foto(page, info, 'publico-menu')
  }
  for (const [ruta, nombre] of [['/como-agendar', 'publico-como-agendar'], ['/terapeutas', 'publico-terapeutas'],
    ['/eventos', 'publico-eventos'], ['/solicitud', 'publico-solicitud']] as const) {
    await page.goto(ruta)
    await foto(page, info, nombre, { completa: !esCelular(info) && ruta === '/solicitud' })
  }
  await page.goto('/login')
  await foto(page, info, 'login')
  await page.goto('/recuperar')
  await foto(page, info, 'recuperar')
})

test('primer ingreso: cambiar la contraseña temporal', async ({ page }, info) => {
  test.skip(esCelular(info), 'una vez basta')
  await iniciarSesion(page, 'lectura')
  await page.waitForURL(/cambiar-contrasena/)
  await foto(page, info, 'cambiar-contrasena')
})

test('portal de terapeutas', async ({ page }, info) => {
  await iniciarSesion(page, 'terapeuta1')
  await page.waitForURL(/\/terapeuta\//)
  const pantallas = esCelular(info)
    ? ['dashboard', 'mi-agenda', 'confirmar', 'mis-pacientes']
    : ['dashboard', 'mi-agenda', 'confirmar', 'mis-pacientes', 'mis-solicitudes', 'pagos', 'consultorios', 'eventos', 'documentos', 'mi-estadistica', 'cuenta']
  for (const p of pantallas) {
    await page.goto(`/terapeuta/${p}`)
    await foto(page, info, `terapeuta-${p}`)
  }
  await page.goto(`/terapeuta/mis-pacientes/${FICHA}`)
  await foto(page, info, 'terapeuta-ficha')
  if (!esCelular(info)) {
    await page.getByRole('button', { name: 'Crear liga de pago' }).scrollIntoViewIfNeeded()
    await foto(page, info, 'terapeuta-ficha-pagos')
  } else {
    await page.goto('/terapeuta/dashboard')
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await foto(page, info, 'terapeuta-menu')
  }
  if (!esCelular(info)) {
    await page.goto('/seguridad')
    await foto(page, info, 'seguridad-1')
    await page.getByRole('button', { name: 'Activar verificación en dos pasos' }).click()
    await page.waitForTimeout(2000)
    await foto(page, info, 'seguridad-2-qr', { sinEsperarRed: true })
  }
  await salir(page)
})

test('panel de coordinación', async ({ page }, info) => {
  await iniciarSesion(page, 'admin')
  await page.waitForURL(/\/admin\//)
  const pantallas = esCelular(info)
    ? ['dashboard', 'calendario', 'pacientes', 'aprobaciones', 'pagos', 'apariencia']
    : ['dashboard', 'calendario', 'pacientes', 'terapeutas', 'aprobaciones', 'pagos', 'consultorios', 'eventos',
       'recordatorios', 'reportes', 'simulador', 'configuracion', 'apariencia', 'usuarios', 'ayuda']
  for (const p of pantallas) {
    await page.goto(`/admin/${p}`)
    await foto(page, info, `admin-${p}`)
  }
  await page.goto(`/admin/pacientes/${FICHA}`)
  await foto(page, info, 'admin-ficha')
  if (esCelular(info)) {
    await page.goto('/admin/dashboard')
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await foto(page, info, 'admin-menu')
    return
  }
  await page.getByRole('button', { name: 'Crear liga de pago' }).scrollIntoViewIfNeeded()
  await foto(page, info, 'admin-ficha-pagos')
  await page.goto('/admin/calendario')
  await page.getByRole('button', { name: /^Nueva / }).click()
  await page.getByRole('dialog').waitFor()
  await foto(page, info, 'admin-calendario-nueva-sesion')
  await page.goto('/admin/aprobaciones')
  await page.getByRole('button', { name: /^Ingresos/ }).click()
  await foto(page, info, 'admin-aprobaciones-ingresos')
  await editorYTemas(page, info)
})

// Acento de cada tema (src/config/apariencia.ts), para saber cuándo el sitio ya lo muestra
const TEMAS: [string, string][] = [['Bruma', '#2F55A4'], ['Arcilla', '#A24F2C'], ['Lavanda', '#6247A0'], ['Noche', '#E0B15C']]

// Va dentro de la sesión del panel (cada inicio de sesión cuenta para el límite de intentos)
async function editorYTemas(page: Page, info: Parameters<typeof foto>[1]) {
  await page.goto('/admin/apariencia')
  await page.getByRole('button', { name: /^Arcilla/ }).click()
  await foto(page, info, 'apariencia-1-tema')
  await page.getByLabel('Mostrar Misión y cuotas').uncheck()
  await page.getByRole('button', { name: 'Subir Servicios' }).click()
  await page.getByRole('heading', { name: 'Secciones de inicio' }).scrollIntoViewIfNeeded()
  await foto(page, info, 'apariencia-2-inicio')

  // Cada tema guardado, visto en el sitio público
  for (const [tema, acento] of TEMAS) {
    await page.goto('/admin/apariencia')
    await page.getByRole('button', { name: new RegExp(`^${tema}`) }).click()
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText(/Apariencia guardada/)).toBeVisible()
    // El sitio guarda la apariencia 10 segundos: se recarga hasta ver el tema nuevo
    await expect.poll(async () => {
      await page.goto('/')
      return page.locator('#apariencia').textContent()
    }, { timeout: 40_000, intervals: [3_000] }).toContain(acento)
    await foto(page, info, `tema-${tema.toLowerCase()}`)
  }
  await rest('system_config?key=eq.apariencia', { method: 'DELETE' })
  // Espera a que el sitio vuelva al tema por defecto antes de las capturas de celular
  await expect.poll(async () => {
    await page.goto('/')
    return page.locator('#apariencia').textContent()
  }, { timeout: 40_000, intervals: [3_000] }).toContain('#3F6B57')
}

// Asistente de IA del panel. El servidor de capturas corre con
// ASISTENTE_PROVEEDOR=demo: la respuesta es el texto fijo del modo de prueba.
// Ojo: cada inicio de sesión cuenta para el límite de intentos (10 cada 15 min
// por IP). Con este test, escritorio y celular juntos suman 9.
async function preguntarAlAsistente(page: Page, pregunta: string) {
  await page.getByRole('button', { name: 'Asistente', exact: true }).click()
  const panel = page.getByTestId('asistente-panel')
  await panel.getByLabel('Escribe tu pregunta').fill(pregunta)
  await panel.getByRole('button', { name: 'Enviar' }).click()
  await expect(panel.getByText(/respuesta de prueba del asistente/)).toBeVisible()
}

test('panel: asistente de IA', async ({ page }, info) => {
  // Coordinación
  await iniciarSesion(page, 'admin')
  await page.waitForURL(/\/admin\//)
  await page.goto('/admin/dashboard')
  await preguntarAlAsistente(page, '¿Cómo registro un pago?')
  await foto(page, info, 'asistente')
  await salir(page)

  // Profesional (terapeuta de ejemplo)
  await iniciarSesion(page, 'terapeuta1')
  await page.waitForURL(/\/terapeuta\//)
  await page.goto('/terapeuta/dashboard')
  await preguntarAlAsistente(page, '¿Cómo confirmo una cita?')
  await foto(page, info, 'asistente-profesional')
  await salir(page)
})
