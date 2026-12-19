// Inicia sesión una vez por rol (con los usuarios de supabase/seed.sql) y
// guarda la sesión para que las demás pruebas no repitan el login (el
// login tiene límite de 10 intentos cada 15 minutos por IP).
import { test as setup } from '@playwright/test'
import { iniciarSesion, SESION_ADMIN, SESION_TERAPEUTA } from './ayuda'

setup('sesión de coordinación', async ({ page }) => {
  await iniciarSesion(page, 'admin')
  await page.waitForURL(/\/admin\//)
  await page.context().storageState({ path: SESION_ADMIN })
})

setup('sesión de terapeuta', async ({ page }) => {
  await iniciarSesion(page, 'terapeuta1')
  await page.waitForURL(/\/terapeuta\//)
  await page.context().storageState({ path: SESION_TERAPEUTA })
})
