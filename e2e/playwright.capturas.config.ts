// ============================================================
// Capturas de pantalla para los manuales (docs/img/).
// No son pruebas: recorren el sistema y guardan imágenes.
// Cómo regenerarlas: e2e/README.md, sección "Capturas para los manuales".
// ============================================================
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './capturas',
  workers: 1,
  timeout: 300_000,
  reporter: 'list',
  use: {
    baseURL: process.env.WEB_URL ?? 'http://127.0.0.1:3000',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  projects: [
    { name: 'instalacion', testMatch: /instalacion\.capturas\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'escritorio', testMatch: /sistema\.capturas\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    // iPhone 13 con densidad 2 (en vez de 3) para que las imágenes pesen menos
    { name: 'celular', testMatch: /sistema\.capturas\.ts/, use: { ...devices['iPhone 13'], deviceScaleFactor: 2 } },
  ],
})
