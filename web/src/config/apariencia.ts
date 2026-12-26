// ============================================================
// config/apariencia.ts — cómo se ve el sistema.
//
// Regla que vive aquí: los temas predefinidos, las fuentes que se pueden
// elegir, las secciones del inicio público y cómo se convierte todo eso en
// variables CSS. Coordinación lo cambia en Panel → Apariencia, que guarda un
// objeto `Apariencia` en system_config (llave "apariencia"); cada página lo
// aplica al cargar.
//
// Quien programa puede cambiar los temas aquí mismo. Los colores de la
// interfaz salen de las variables --brand-* (app/globals.css), así que todo
// el sistema (sitio público, portal y panel) cambia junto.
//
// Nada de lo que llega de la base se usa sin pasar por normalizarApariencia():
// un color mal escrito o una fuente que no existe se cambia por el valor del
// tema por defecto, y el sistema nunca se rompe por esto.
// ============================================================

import { marca, type Texto } from '../lib/idiomas/nucleo.ts'

// ── Fuentes ─────────────────────────────────────────────────
// Cada una se carga en src/lib/fuentes.ts con next/font (se sirven desde tu
// propio dominio). La variable CSS de cada una tiene que coincidir.
export const FUENTES = {
  jakarta:   { nombre: 'Plus Jakarta Sans', variable: '--font-jakarta',   estilo: marca('Sans moderna') },
  inter:     { nombre: 'Inter',             variable: '--font-inter',     estilo: marca('Sans neutra') },
  manrope:   { nombre: 'Manrope',           variable: '--font-manrope',   estilo: marca('Sans geométrica') },
  grotesk:   { nombre: 'Space Grotesk',     variable: '--font-grotesk',   estilo: marca('Sans con carácter') },
  fraunces:  { nombre: 'Fraunces',          variable: '--font-fraunces',  estilo: marca('Serif editorial') },
  dmserif:   { nombre: 'DM Serif Display',  variable: '--font-dmserif',   estilo: marca('Serif elegante') },
  lora:      { nombre: 'Lora',              variable: '--font-lora',      estilo: marca('Serif clásica') },
} as const

export type FuenteId = keyof typeof FUENTES
export const FUENTE_IDS = Object.keys(FUENTES) as FuenteId[]

// ── Secciones del inicio público ────────────────────────────
export const SECCIONES_INICIO = {
  hero:      marca('Portada principal (título y botones)'),
  mision:    marca('Misión y cuotas'),
  servicios: marca('Servicios'),
  pasos:     marca('Cómo agendar'),
  donantes:  marca('Donativos (si están encendidos)'),
} as const

export type SeccionId = keyof typeof SECCIONES_INICIO
export const SECCION_IDS = Object.keys(SECCIONES_INICIO) as SeccionId[]

export type Esquinas = 'rectas' | 'suaves' | 'redondas'

export interface Apariencia {
  tema: string                    // id del tema del que partió (solo informativo)
  colores: {
    acento: string                // botones, enlaces y detalles (#RRGGBB)
    texto: string                 // texto principal
    fondo: string                 // fondo de las páginas
    superficie: string            // tarjetas y paneles
    borde: string                 // líneas y separadores
    secundario: string            // texto secundario
  }
  fuentes: { titulos: FuenteId; texto: FuenteId }
  titulosMayusculas: boolean
  esquinas: Esquinas
  inicio: { id: SeccionId; visible: boolean }[]
}

// ── Temas predefinidos ──────────────────────────────────────
const INICIO_COMPLETO = SECCION_IDS.map(id => ({ id, visible: true }))

export interface Tema { id: string; nombre: Texto; descripcion: Texto; apariencia: Apariencia }

export const TEMAS: Tema[] = [
  {
    id: 'salvia', nombre: marca('Salvia'), descripcion: marca('Sereno y cálido: verde salvia, blanco hueso y serif elegante.'),
    apariencia: {
      tema: 'salvia',
      colores: { acento: '#3F6B57', texto: '#18211D', fondo: '#F6F7F4', superficie: '#FFFFFF', borde: '#E1E6E0', secundario: '#5B6660' },
      fuentes: { titulos: 'dmserif', texto: 'jakarta' },
      titulosMayusculas: false, esquinas: 'suaves', inicio: INICIO_COMPLETO,
    },
  },
  {
    id: 'bruma', nombre: marca('Bruma'), descripcion: marca('Claro y profesional: blanco, gris azulado y azul profundo.'),
    apariencia: {
      tema: 'bruma',
      colores: { acento: '#2F55A4', texto: '#111827', fondo: '#F7F9FC', superficie: '#FFFFFF', borde: '#E2E8F0', secundario: '#5B6578' },
      fuentes: { titulos: 'inter', texto: 'inter' },
      titulosMayusculas: false, esquinas: 'suaves', inicio: INICIO_COMPLETO,
    },
  },
  {
    id: 'arcilla', nombre: marca('Arcilla'), descripcion: marca('Cercano y editorial: tonos tierra y serif con personalidad.'),
    apariencia: {
      tema: 'arcilla',
      colores: { acento: '#A24F2C', texto: '#211A16', fondo: '#FAF6F1', superficie: '#FFFFFF', borde: '#EADFD3', secundario: '#6E6157' },
      fuentes: { titulos: 'fraunces', texto: 'manrope' },
      titulosMayusculas: false, esquinas: 'redondas', inicio: INICIO_COMPLETO,
    },
  },
  {
    id: 'lavanda', nombre: marca('Lavanda'), descripcion: marca('Suave y acogedor: lila profundo sobre blanco y esquinas redondas.'),
    apariencia: {
      tema: 'lavanda',
      colores: { acento: '#6247A0', texto: '#1D1A26', fondo: '#F8F7FB', superficie: '#FFFFFF', borde: '#E6E2EF', secundario: '#625D70' },
      fuentes: { titulos: 'lora', texto: 'manrope' },
      titulosMayusculas: false, esquinas: 'redondas', inicio: INICIO_COMPLETO,
    },
  },
  {
    id: 'noche', nombre: marca('Noche'), descripcion: marca('Oscuro y sobrio: azul noche con acento dorado, para pantallas con poca luz.'),
    apariencia: {
      tema: 'noche',
      colores: { acento: '#E0B15C', texto: '#E8ECF3', fondo: '#10151F', superficie: '#172031', borde: '#26314A', secundario: '#9AA5B8' },
      fuentes: { titulos: 'grotesk', texto: 'inter' },
      titulosMayusculas: false, esquinas: 'rectas', inicio: INICIO_COMPLETO,
    },
  },
]

export const APARIENCIA_POR_DEFECTO: Apariencia = TEMAS[0].apariencia

// ── Validación ──────────────────────────────────────────────
const HEX = /^#[0-9a-fA-F]{6}$/

function color(valor: unknown, respaldo: string): string {
  return typeof valor === 'string' && HEX.test(valor.trim()) ? valor.trim().toUpperCase() : respaldo
}

function fuente(valor: unknown, respaldo: FuenteId): FuenteId {
  return typeof valor === 'string' && valor in FUENTES ? (valor as FuenteId) : respaldo
}

/**
 * Convierte lo que venga de la base (o del formulario) en una Apariencia válida.
 * Lo que falte o esté mal se toma del tema por defecto. El inicio siempre trae
 * todas las secciones, sin repetidas, en el orden guardado.
 */
export function normalizarApariencia(entrada: unknown): Apariencia {
  const d = APARIENCIA_POR_DEFECTO
  const e = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>
  const c = (e.colores && typeof e.colores === 'object' ? e.colores : {}) as Record<string, unknown>
  const f = (e.fuentes && typeof e.fuentes === 'object' ? e.fuentes : {}) as Record<string, unknown>

  const vistas = new Set<SeccionId>()
  const inicio: Apariencia['inicio'] = []
  for (const s of Array.isArray(e.inicio) ? e.inicio : []) {
    const id = (s as { id?: unknown })?.id
    if (typeof id === 'string' && id in SECCIONES_INICIO && !vistas.has(id as SeccionId)) {
      vistas.add(id as SeccionId)
      inicio.push({ id: id as SeccionId, visible: (s as { visible?: unknown }).visible !== false })
    }
  }
  for (const id of SECCION_IDS) if (!vistas.has(id)) inicio.push({ id, visible: true })

  return {
    tema: typeof e.tema === 'string' ? e.tema.slice(0, 40) : d.tema,
    colores: {
      acento:     color(c.acento, d.colores.acento),
      texto:      color(c.texto, d.colores.texto),
      fondo:      color(c.fondo, d.colores.fondo),
      superficie: color(c.superficie, d.colores.superficie),
      borde:      color(c.borde, d.colores.borde),
      secundario: color(c.secundario, d.colores.secundario),
    },
    fuentes: { titulos: fuente(f.titulos, d.fuentes.titulos), texto: fuente(f.texto, d.fuentes.texto) },
    titulosMayusculas: typeof e.titulosMayusculas === 'boolean' ? e.titulosMayusculas : d.titulosMayusculas,
    esquinas: e.esquinas === 'rectas' || e.esquinas === 'suaves' || e.esquinas === 'redondas' ? e.esquinas : d.esquinas,
    inicio,
  }
}

// ── Colores ─────────────────────────────────────────────────
function canales(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminancia(hex: string): number {
  const [r, g, b] = canales(hex).map(v => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contraste WCAG entre dos colores (1 a 21). 4.5 o más se lee bien. */
export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100
}

/** true si el fondo es oscuro: entonces se usan colores de estado más claros. */
export function esOscuro(a: Apariencia): boolean {
  return luminancia(a.colores.fondo) < 0.18
}

// Colores de estado (éxito, aviso, error, información…). No se eligen en el
// panel: se ajustan solos para que se lean sobre fondo claro u oscuro.
const ESTADOS_CLARO = { red: '#B42318', orange: '#B54708', yellow: '#946200', green: '#16794D', blue: '#1F63A8', purple: '#6941C6' }
const ESTADOS_OSCURO = { red: '#F97066', orange: '#FDA25B', yellow: '#FAC958', green: '#47CD89', blue: '#65B2F5', purple: '#B692F6' }

const RADIOS: Record<Esquinas, string> = { rectas: '0.25rem', suaves: '0.75rem', redondas: '1.25rem' }

/** Variables CSS que aplica el sistema (y la vista previa del editor). */
export function variablesApariencia(a: Apariencia): Record<string, string> {
  const estados = esOscuro(a) ? ESTADOS_OSCURO : ESTADOS_CLARO
  return {
    '--brand-bg': a.colores.fondo,
    '--brand-surface': a.colores.superficie,
    '--brand-surface-2': `color-mix(in srgb, ${a.colores.superficie} 94%, ${a.colores.texto})`,
    '--brand-border': a.colores.borde,
    '--brand-text': a.colores.texto,
    '--brand-muted': a.colores.secundario,
    '--brand-teal': a.colores.acento,
    '--brand-accent': a.colores.acento,
    '--brand-red': estados.red,
    '--brand-danger': estados.red,
    '--brand-orange': estados.orange,
    '--brand-yellow': estados.yellow,
    '--brand-warning': estados.yellow,
    '--brand-green': estados.green,
    '--brand-blue': estados.blue,
    '--brand-info': estados.blue,
    '--brand-purple': estados.purple,
    '--esquema': esOscuro(a) ? 'dark' : 'light',
    '--fuente-titulos': `var(${FUENTES[a.fuentes.titulos].variable})`,
    '--fuente-texto': `var(${FUENTES[a.fuentes.texto].variable})`,
    '--titulos-transform': a.titulosMayusculas ? 'uppercase' : 'none',
    '--radio': RADIOS[a.esquinas],
  }
}

/** Las mismas variables como texto CSS para un <style> en la página. */
export function cssApariencia(a: Apariencia): string {
  const cuerpo = Object.entries(variablesApariencia(a)).map(([k, v]) => `${k}:${v};`).join('')
  return `:root{${cuerpo}}`
}
