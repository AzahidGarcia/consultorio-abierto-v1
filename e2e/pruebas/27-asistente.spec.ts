// Asistente de IA del panel, con el proveedor "demo" (ASISTENTE_PROVEEDOR=demo
// en el job e2e del CI): responde un texto fijo sin red ni llaves.
import { test, expect } from '@playwright/test'
import { vigilarErrores, sinDesbordeHorizontal, soloEscritorioChromium, SESION_ADMIN, SESION_TERAPEUTA } from './ayuda'

test.describe('coordinación', () => {
  test.use({ storageState: SESION_ADMIN })

  test('abrir, preguntar, ver la respuesta demo y cerrar', async ({ page }) => {
    const revisar = vigilarErrores(page)
    await page.goto('/admin/dashboard')
    const boton = page.getByRole('button', { name: 'Asistente', exact: true })
    await boton.click()

    const panel = page.getByTestId('asistente-panel')
    await expect(panel).toBeVisible()
    // Aviso de privacidad (demo cuenta como proceso local)
    await expect(panel.getByText(/No escribas datos personales/)).toBeVisible()
    await expect(panel.getByText(/se procesa en el servidor de tu organización/)).toBeVisible()

    await panel.getByLabel('Escribe tu pregunta').fill('¿Cómo registro un pago?')
    await panel.getByRole('button', { name: 'Enviar' }).click()
    await expect(panel.getByText(/respuesta de prueba del asistente/)).toBeVisible()
    await expect(panel.getByText(/«¿Cómo registro un pago\?»/)).toBeVisible()
    await sinDesbordeHorizontal(page)

    await panel.getByRole('button', { name: 'Cerrar', exact: true }).click()
    await expect(panel).toHaveCount(0)
    await expect(boton).toBeVisible()
    revisar()
  })

  test('la API valida lo que recibe', async ({ page }, info) => {
    test.skip(!soloEscritorioChromium(info), 'basta en un proyecto')
    await page.goto('/admin/dashboard')
    // Sin mensajes y con el último mensaje del asistente: rechazado
    const vacio = await page.request.post('/api/asistente', { data: { mensajes: [] }, failOnStatusCode: false })
    expect(vacio.status()).toBe(400)
    const alReves = await page.request.post('/api/asistente', {
      data: { mensajes: [{ rol: 'usuario', texto: 'hola' }, { rol: 'asistente', texto: 'hola' }] },
      failOnStatusCode: false,
    })
    expect(alReves.status()).toBe(400)
  })
})

test.describe('terapeuta', () => {
  test.use({ storageState: SESION_TERAPEUTA })

  test('una sugerencia responde y el botón no tapa la barra inferior', async ({ page }) => {
    const revisar = vigilarErrores(page)
    await page.goto('/terapeuta/dashboard')
    const boton = page.getByRole('button', { name: 'Asistente', exact: true })
    await expect(boton).toBeVisible()

    // En celular hay barra inferior: el botón debe quedar arriba de ella
    const barra = page.getByRole('navigation', { name: 'Navegación inferior' })
    if (await barra.isVisible()) {
      const cajaBoton = await boton.boundingBox()
      const cajaBarra = await barra.boundingBox()
      expect(cajaBoton && cajaBarra && cajaBoton.y + cajaBoton.height <= cajaBarra.y).toBeTruthy()
    }

    await boton.click()
    const panel = page.getByTestId('asistente-panel')
    // Primera pregunta de ejemplo del chat vacío
    await panel.getByRole('button', { name: /^¿Cómo confirmo/ }).click()
    await expect(panel.getByText(/respuesta de prueba del asistente/)).toBeVisible()
    await panel.getByRole('button', { name: 'Cerrar', exact: true }).click()
    await expect(panel).toHaveCount(0)
    revisar()
  })
})

test('la API del asistente rechaza a quien no tiene sesión', async ({ playwright, baseURL }) => {
  // Contexto nuevo, sin cookies
  const anonimo = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  const res = await anonimo.post('/api/asistente', {
    data: { mensajes: [{ rol: 'usuario', texto: 'hola' }] },
    failOnStatusCode: false,
  })
  expect([401, 403]).toContain(res.status())
  await anonimo.dispose()
})
