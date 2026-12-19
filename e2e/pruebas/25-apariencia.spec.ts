// Editor de apariencia (Panel → Apariencia) y su efecto en el sitio público.
import { test, expect } from '@playwright/test'
import { vigilarErrores, sinDesbordeHorizontal, soloEscritorioChromium, SESION_ADMIN, rest } from './ayuda'

test.use({ storageState: SESION_ADMIN })

test('el editor carga, la vista previa cambia con un tema y avisa si un color se lee mal', async ({ page }) => {
  const revisar = vigilarErrores(page)
  await page.goto('/admin/apariencia')
  await expect(page.getByRole('heading', { name: 'Apariencia', level: 1 })).toBeVisible()
  await sinDesbordeHorizontal(page)

  const vista = page.getByTestId('vista-previa')
  // Bruma usa el acento #2F55A4
  await page.getByRole('button', { name: /^Bruma/ }).click()
  await expect(page.getByRole('button', { name: /^Bruma/ })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => vista.evaluate(el => el.style.getPropertyValue('--brand-teal'))).toBe('#2F55A4')

  // Un texto claro sobre fondo claro muestra el aviso de legibilidad
  await page.getByLabel('Texto', { exact: true }).fill('#EEEEEE')
  await expect(page.getByText(/El texto se lee poco sobre el fondo/)).toBeVisible()

  // Ocultar una sección la quita de la vista previa; Deshacer la regresa
  await page.getByLabel('Mostrar Servicios').uncheck()
  await expect(vista.getByText('Áreas de atención')).toHaveCount(0)
  await page.getByRole('button', { name: 'Deshacer cambios' }).click()
  await expect(vista.getByText('Áreas de atención')).toBeVisible()
  revisar()
})

test('guardar un tema cambia el sitio y el orden de inicio', async ({ page }, info) => {
  test.skip(!soloEscritorioChromium(info), 'cambia datos: solo en un proyecto')
  const revisar = vigilarErrores(page)
  try {
    await page.goto('/admin/apariencia')
    await page.getByRole('button', { name: /^Arcilla/ }).click()
    await page.getByLabel('Mostrar Misión y cuotas').uncheck()
    await page.getByRole('button', { name: 'Subir Servicios' }).click()
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText(/Apariencia guardada/)).toBeVisible()

    // En la base quedó validado
    const [fila] = await rest('system_config?key=eq.apariencia&select=value')
    expect(fila.value.tema).toBe('arcilla')
    expect(fila.value.inicio.map((s: { id: string }) => s.id)).toEqual(['hero', 'servicios', 'mision', 'pasos', 'donantes'])

    // El sitio guarda la apariencia 10 segundos: se recarga hasta ver el cambio
    await expect.poll(async () => {
      await page.goto('/')
      return page.locator('[data-seccion]').evaluateAll(els => els.map(e => e.getAttribute('data-seccion')))
    }, { timeout: 40_000, intervals: [3_000] }).toEqual(['hero', 'servicios', 'pasos', 'donantes'])
    const acento = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand-teal').trim())
    expect(acento.toUpperCase()).toBe('#A24F2C')
    revisar()
  } finally {
    // Regresa el sitio al tema por defecto para las demás pruebas
    await rest('system_config?key=eq.apariencia', { method: 'DELETE' })
  }
})

test('la apariencia no se guarda con colores inválidos', async ({ page }, info) => {
  test.skip(!soloEscritorioChromium(info), 'basta en un proyecto')
  await page.goto('/admin/apariencia')
  await page.getByLabel('Acento', { exact: true }).fill('rojo')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText(/Revisa los colores/)).toBeVisible()
  expect(await rest('system_config?key=eq.apariencia&select=value')).toEqual([])
})

test('la API de apariencia rechaza a quien no tiene sesión', async ({ playwright, baseURL }) => {
  // Contexto nuevo, sin las cookies de coordinación
  const anonimo = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  const res = await anonimo.put('/api/apariencia', { data: { tema: 'noche' }, failOnStatusCode: false })
  expect([401, 403]).toContain(res.status())
  await anonimo.dispose()
  // Y nada se guardó
  expect(await rest('system_config?key=eq.apariencia&select=value')).toEqual([])
})
