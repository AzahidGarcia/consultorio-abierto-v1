// Instalación guiada (/instalar) sobre una base recién creada, SIN datos de
// ejemplo: revisa la lista de verificación y crea la primera cuenta.
import { test, expect } from '@playwright/test'
import { vigilarErrores, iniciarSesion } from './ayuda'

const CLAVE = process.env.CLAVE_INSTALACION ?? 'clave-de-prueba-e2e'

test('la primera cuenta de coordinación se crea desde /instalar', async ({ page, browser }) => {
  const revisar = vigilarErrores(page)
  await page.goto('/instalar')
  await expect(page.getByRole('heading', { name: /Instalación de/ })).toBeVisible()
  await expect(page.getByText('Variables de Supabase', { exact: true })).toBeVisible()
  await expect(page.getByText('Todas las tablas están creadas.', { exact: true })).toBeVisible()
  await expect(page.getByText('Todavía no hay ninguna. Créala con el formulario de abajo.', { exact: true })).toBeVisible()

  // Clave equivocada: no crea nada
  await page.getByLabel('Clave de instalación (CLAVE_INSTALACION)').fill('clave-equivocada')
  await page.getByLabel('Tu nombre').fill('Coordinación E2E')
  await page.getByLabel(/Usuario para entrar/).fill('coordinacion-e2e')
  await page.getByLabel('Correo').fill('coordinacion-e2e@example.org')
  await page.getByLabel(/Contraseña \(mínimo/).fill('una-clave-larga-de-prueba')
  await page.getByRole('button', { name: 'Crear cuenta de coordinación' }).click()
  await expect(page.getByText('La clave de instalación no coincide.', { exact: true })).toBeVisible()

  // Clave correcta: crea la cuenta
  await page.getByLabel('Clave de instalación (CLAVE_INSTALACION)').fill(CLAVE)
  await page.getByRole('button', { name: 'Crear cuenta de coordinación' }).click()
  await expect(page.getByText(/^Cuenta creada\./)).toBeVisible()

  // Ya puede entrar con su usuario
  await iniciarSesion(page, 'coordinacion-e2e', 'una-clave-larga-de-prueba')
  await expect(page).toHaveURL(/\/admin\/dashboard/)
  revisar()

  // Sin sesión, /instalar ya solo dice que está instalado (sin formulario)
  const anonimo = await browser.newContext()
  const otra = await anonimo.newPage()
  await otra.goto('/instalar')
  await expect(otra.getByText(/ya está instalado/)).toBeVisible()
  await expect(otra.getByRole('button', { name: 'Crear cuenta de coordinación' })).toHaveCount(0)
  await anonimo.close()
})
