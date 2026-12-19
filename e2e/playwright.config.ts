// ============================================================
// Pruebas de punta a punta (Playwright).
//
// Corren contra la app real (http://127.0.0.1:3000) conectada a un
// Supabase LOCAL con datos de ejemplo. Nunca apuntes esto a producción.
// Cómo correrlas: e2e/README.md. En CI: job "e2e" de .github/workflows/ci.yml.
//
// Cada prueba corre en 5 combinaciones de navegador y pantalla:
//   escritorio en Chromium, Firefox y WebKit (motor de Safari),
//   celular (Pixel 7, Chromium) y celular/tableta Apple (iPhone 13 y iPad, WebKit).
// ============================================================
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './pruebas',
  // Las pruebas cambian datos (pagos, solicitudes): una a la vez y en orden
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  projects: [
    // 1) Instalación: crea la primera cuenta en una base SIN datos de ejemplo
    { name: 'instalacion', testMatch: /00-instalacion\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    // 2) Inicia sesión una vez por rol y guarda la sesión para las demás
    { name: 'sesiones', testMatch: /sesiones\.setup\.ts/, use: { ...devices['Desktop Chrome'] } },
    ...[
      { name: 'escritorio-chromium', use: { ...devices['Desktop Chrome'] } },
      { name: 'escritorio-firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'escritorio-webkit', use: { ...devices['Desktop Safari'] } },
      { name: 'celular-android', use: { ...devices['Pixel 7'] } },
      { name: 'celular-iphone', use: { ...devices['iPhone 13'] } },
      { name: 'tableta-ipad', use: { ...devices['iPad (gen 7)'] } },
    ].map((p) => ({ ...p, testIgnore: [/00-instalacion/, /sesiones\.setup/], dependencies: ['sesiones'] })),
  ],
})
