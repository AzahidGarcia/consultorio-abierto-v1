// Selector de idioma: cambia el idioma de la página, se recuerda al recargar y
// al pasar a otra pantalla, y sin elección se ve en español.
import { test, expect } from '@playwright/test'
import { vigilarErrores } from './ayuda'

test('elegir idioma se recuerda entre páginas', async ({ page }) => {
  const revisar = vigilarErrores(page)
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('lang', 'es-MX')

  const selector = page.locator('[data-selector-idioma] select')
  await selector.selectOption({ label: '日本語' })
  await expect(html).toHaveAttribute('lang', 'ja')
  await page.reload()
  await expect(html).toHaveAttribute('lang', 'ja')
  await page.goto('/login')
  await expect(html).toHaveAttribute('lang', 'ja')
  await page.waitForLoadState('networkidle')

  await selector.selectOption('es-MX')
  await expect(html).toHaveAttribute('lang', 'es-MX')
  await expect(page.getByLabel('Nombre de usuario')).toBeVisible()
  revisar()
})
