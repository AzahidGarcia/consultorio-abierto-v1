// Recuperar contraseña: la pantalla responde y Supabase local manda el
// correo (se revisa en Mailpit, el buzón de prueba de `supabase start`).
import { test, expect } from '@playwright/test'
import { rest, soloEscritorioChromium } from './ayuda'

const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

test('pedir el enlace de recuperación manda un correo', async ({ page }, info) => {
  test.skip(!soloEscritorioChromium(info), 'Supabase local limita los correos por hora')
  const [admin] = await rest('profiles?select=email&username=eq.admin')
  await page.goto('/recuperar')
  await page.getByLabel('Correo electrónico').fill(admin.email)
  await page.getByRole('button', { name: 'Enviar enlace' }).click()
  await expect(page.getByText(/recibirás un correo/)).toBeVisible()

  // El correo llega al buzón de prueba
  await expect.poll(async () => {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent('to:' + admin.email)}`)
    if (!res.ok) return 0
    return (await res.json()).messages_count ?? 0
  }, { timeout: 20_000 }).toBeGreaterThan(0)
})
