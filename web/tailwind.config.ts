/**
 * Tailwind CSS v4 se configura desde CSS: este archivo no define colores ni
 * fuentes y Tailwind no lo lee para el tema. Se deja solo como guía.
 *
 * Dónde se cambia la apariencia:
 * - Sin programar: Panel → Apariencia (colores, fuentes, esquinas, secciones de inicio).
 * - Programando:
 *   - src/config/apariencia.ts → temas predefinidos, fuentes disponibles y validación.
 *   - src/app/globals.css      → tokens de diseño (--brand-*, --fuente-*, --radio)
 *     con los valores del tema por defecto, y el bloque @theme que los conecta
 *     con las clases de Tailwind (bg-brand-surface, text-brand-teal, font-titulos…).
 *   - src/lib/fuentes.ts       → qué fuentes de Google se cargan.
 */
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: { extend: {} },
  plugins: [],
}

export default config
