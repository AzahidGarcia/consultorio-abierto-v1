// Fuentes que se pueden elegir en Panel → Apariencia.
// next/font las descarga al compilar y las sirve desde tu propio dominio.
// preload: false → el navegador solo baja las que el sitio usa de verdad.
// Para agregar una: cárgala aquí y regístrala en src/config/apariencia.ts (FUENTES)
// con la misma variable CSS. (next/font pide las opciones escritas tal cual en cada llamada.)
import { Plus_Jakarta_Sans, Inter, Manrope, Space_Grotesk, Fraunces, DM_Serif_Display, Lora } from 'next/font/google'

const jakarta  = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-jakarta' })
const inter    = Inter({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-inter' })
const manrope  = Manrope({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-manrope' })
const grotesk  = Space_Grotesk({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-grotesk' })
const fraunces = Fraunces({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-fraunces' })
const dmserif  = DM_Serif_Display({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-dmserif' })
const lora     = Lora({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-lora' })

/** Clases que definen las variables CSS de todas las fuentes (van en <html>). */
export const clasesFuentes = [jakarta, inter, manrope, grotesk, fraunces, dmserif, lora]
  .map(f => f.variable)
  .join(' ')
