// Portal de terapeutas: agenda, personas asignadas, ficha y pagos.
import { test, expect } from '@playwright/test'
import { vigilarErrores, sinDesbordeHorizontal, SESION_TERAPEUTA } from './ayuda'

test.use({ storageState: SESION_TERAPEUTA })

const PANTALLAS = [
  '/terapeuta/dashboard', '/terapeuta/mi-agenda', '/terapeuta/mis-pacientes', '/terapeuta/confirmar',
  '/terapeuta/mis-solicitudes', '/terapeuta/pagos', '/terapeuta/consultorios', '/terapeuta/eventos',
  '/terapeuta/documentos', '/terapeuta/mi-estadistica', '/terapeuta/cuenta', '/terapeuta/ayuda',
]

for (const ruta of PANTALLAS) {
  test(`pantalla ${ruta}`, async ({ page }) => {
    const revisar = vigilarErrores(page)
    const res = await page.goto(ruta)
    expect(res?.status(), `estado HTTP de ${ruta}`).toBeLessThan(400)
    await expect(page).toHaveURL(new RegExp(ruta.replace(/\//g, '\\/')))
    await page.waitForLoadState('networkidle')
    await sinDesbordeHorizontal(page)
    revisar()
  })
}

test('ficha de una persona asignada', async ({ page }) => {
  const revisar = vigilarErrores(page)
  await page.goto('/terapeuta/mis-pacientes')
  const enlace = page.locator('a[href^="/terapeuta/mis-pacientes/"]').first()
  await enlace.click()
  await expect(page).toHaveURL(/\/terapeuta\/mis-pacientes\/[0-9a-f-]{36}/)
  await expect(page.getByText(/^Pagos recientes/).first()).toBeVisible()
  await sinDesbordeHorizontal(page)
  revisar()
})

test('una terapeuta no entra al panel de coordinación', async ({ page }) => {
  await page.goto('/admin/dashboard')
  await expect(page).not.toHaveURL(/\/admin\/dashboard/)
})
