// Capturas de la instalación guiada (/instalar). Corre sobre una base VACÍA,
// antes de cargar los datos de ejemplo.
import { test } from '@playwright/test'
import { foto } from './ayuda'

test('instalación', async ({ page }, info) => {
  await page.goto('/instalar')
  await foto(page, info, 'instalar-1-revision', { completa: true })

  await page.getByLabel('Clave de instalación (CLAVE_INSTALACION)').fill(process.env.CLAVE_INSTALACION ?? '')
  await page.getByLabel('Tu nombre').fill('Mariana Coordinación')
  await page.getByLabel(/Usuario/).first().fill('mariana')
  await page.getByLabel(/Correo/).first().fill('mariana@example.org')
  await page.getByLabel(/Contraseña/).first().fill('una-clave-larga-de-ejemplo')
  await foto(page, info, 'instalar-2-formulario', { completa: true })
  await page.getByRole('button', { name: 'Crear cuenta de coordinación' }).click()
  await page.getByText(/^Cuenta creada\./).waitFor()
  await foto(page, info, 'instalar-3-listo', { completa: true })
})
