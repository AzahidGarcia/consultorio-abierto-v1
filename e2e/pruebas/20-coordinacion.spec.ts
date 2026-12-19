// Panel de coordinación: cada pantalla carga sin errores ni desborde, la
// ficha muestra la liga de pago (pago en línea activo en CI), y las
// funciones de dinero y exportación responden bien.
import { test, expect } from '@playwright/test'
import { vigilarErrores, sinDesbordeHorizontal, soloEscritorioChromium, SESION_ADMIN, rest } from './ayuda'

test.use({ storageState: SESION_ADMIN })

const PANTALLAS = [
  '/admin/dashboard', '/admin/calendario', '/admin/pacientes', '/admin/terapeutas', '/admin/pagos',
  '/admin/aprobaciones', '/admin/reportes', '/admin/consultorios', '/admin/eventos', '/admin/recordatorios',
  '/admin/configuracion', '/admin/apariencia', '/admin/usuarios', '/admin/ayuda', '/instalar',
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

test('ficha de una persona atendida con liga de pago', async ({ page }) => {
  const revisar = vigilarErrores(page)
  const [paciente] = await rest('patients?select=id&status=eq.active&session_fee=gt.0&limit=1')
  await page.goto(`/admin/pacientes/${paciente.id}`)
  await expect(page.getByText(/^Pagos recientes/).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Crear liga de pago' })).toBeVisible()
  await sinDesbordeHorizontal(page)
  revisar()
})

test('en celular el menú del panel se abre y navega', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) >= 768, 'solo en pantallas angostas')
  await page.goto('/admin/dashboard')
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  await page.getByRole('link', { name: 'Pagos' }).first().click()
  await expect(page).toHaveURL(/\/admin\/pagos/)
})

test('registrar un pago reparte el monto y aparece en la lista', async ({ page }, info) => {
  test.skip(!soloEscritorioChromium(info), 'cambia datos: solo en un proyecto')
  const [paciente] = await rest('patients?select=id,therapist_id,session_fee&status=eq.active&session_fee=gte.200&limit=1')
  const res = await page.request.post('/api/payments', {
    data: { patient_id: paciente.id, amount: 200, payment_method: 'transfer', verification_notes: 'prueba e2e' },
  })
  expect(res.status(), await res.text()).toBeLessThan(300)
  const pago = await res.json()
  expect(Number(pago.therapist_share) + Number(pago.association_share)).toBeCloseTo(200)
  const lista = await page.request.get('/api/payments')
  expect((await lista.json()).some((p: { id: string }) => p.id === pago.id)).toBeTruthy()
})

test('exportar CSV de personas atendidas sin datos sensibles', async ({ page }, info) => {
  test.skip(!soloEscritorioChromium(info), 'una vez basta')
  const res = await page.request.get('/api/export?entity=patients')
  expect(res.status()).toBe(200)
  const csv = await res.text()
  const encabezado = csv.split('\n')[0]
  expect(encabezado).toContain('Nombre legal')
  expect(encabezado).not.toContain('Motivo de consulta')
  expect(encabezado).not.toContain('Contacto emergencia')
})
