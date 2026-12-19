// Sitio público: cada página carga sin errores y sin desbordarse a lo
// ancho, en todos los tamaños de pantalla; el formulario de solicitud funciona.
import { test, expect } from '@playwright/test'
import { vigilarErrores, sinDesbordeHorizontal } from './ayuda'

const PAGINAS = ['/', '/como-agendar', '/terapeutas', '/solicitud', '/contacto', '/eventos', '/aviso-de-privacidad', '/login', '/recuperar']

for (const ruta of PAGINAS) {
  test(`página pública ${ruta}`, async ({ page }) => {
    const revisar = vigilarErrores(page)
    const res = await page.goto(ruta)
    expect(res?.status(), `estado HTTP de ${ruta}`).toBeLessThan(400)
    await page.waitForLoadState('networkidle')
    await sinDesbordeHorizontal(page)
    revisar()
  })
}

test('el menú público se abre en celular', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) >= 768, 'solo en pantallas angostas')
  await page.goto('/')
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  await expect(page.getByRole('navigation', { name: 'Menú móvil' })).toBeVisible()
})

test('enviar una solicitud de atención', async ({ page }, info) => {
  // El formulario acepta 5 envíos por hora por IP: se prueba en dos pantallas
  test.skip(!['escritorio-chromium', 'celular-iphone'].includes(info.project.name), 'límite de envíos')
  const revisar = vigilarErrores(page)
  await page.goto('/solicitud')
  // Por defecto no se aceptan menores en línea: no aparece la opción
  await expect(page.getByText(/menos de 18 años/)).toBeVisible()
  await page.getByLabel('Nombre legal *').fill('Persona de Prueba')
  await page.getByLabel('¿Cómo te gusta que te llamen? *').fill('Prueba')
  await page.getByLabel('Teléfono *').first().fill('5512345678')
  await page.getByLabel('Nombre *').fill('Contacto de Prueba')
  await page.getByLabel('Teléfono *').nth(1).fill('5587654321')
  await page.getByRole('checkbox').last().check()
  await page.getByRole('button', { name: 'Enviar solicitud' }).click()
  await expect(page.getByRole('heading', { name: '¡Solicitud enviada!' })).toBeVisible()
  revisar()
})

test('inicio muestra sus secciones en el orden por defecto', async ({ page }) => {
  await page.goto('/')
  const orden = await page.locator('[data-seccion]').evaluateAll(els => els.map(e => e.getAttribute('data-seccion')))
  // "donantes" aparece solo si los donativos están encendidos
  expect(orden.slice(0, 4)).toEqual(['hero', 'mision', 'servicios', 'pasos'])
})
