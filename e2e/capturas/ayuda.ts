// Utilidades para tomar las capturas de los manuales.
import type { Page, TestInfo } from '@playwright/test'
import { iniciarSesion } from '../pruebas/ayuda'

export { iniciarSesion }

/**
 * Guarda una captura en docs/img/<escritorio|celular>/<nombre>.png.
 * Espera a que la página termine de cargar y quita animaciones para que salga nítida.
 */
export async function foto(page: Page, info: TestInfo, nombre: string, opciones: { completa?: boolean; sinEsperarRed?: boolean } = {}) {
  if (!opciones.sinEsperarRed) await page.waitForLoadState('networkidle')
  // Animaciones al final al instante (no "none": algunas entradas parten de opacidad 0)
  await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  await page.screenshot({ path: `../docs/img/${info.project.name}/${nombre}.png`, fullPage: opciones.completa ?? false })
}

export const esCelular = (info: TestInfo) => info.project.name === 'celular'
