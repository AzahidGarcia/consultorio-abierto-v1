// ============================================================
// Asistente de IA del panel: reglas puras (sin red, sin base de datos).
//
// Qué es: un chat para el EQUIPO (coordinación, profesionales, lectura y
// calendario) que ayuda a usar el sistema: "¿cómo registro un pago?",
// "¿qué significa En pausa?", "redacta un aviso de cierre por vacaciones".
//
// Qué NO hace: no lee la base de datos ni envía datos de personas atendidas
// al proveedor. Lo único que recibe el modelo es:
//   - el nombre del sistema y las palabras del nicho (paciente, sesión...),
//   - la pantalla en la que está la persona (su ruta) y la ayuda de esa pantalla,
//   - una guía corta de las secciones del panel,
//   - y lo que la persona escribe en el chat (por eso el aviso de privacidad).
//
// Funciona con cualquier modelo. Se elige con variables de entorno (solo
// servidor; la llave nunca llega al navegador):
//   ASISTENTE_PROVEEDOR  desactivado (por defecto) | openai | anthropic | gemini | demo
//   ASISTENTE_MODELO     nombre del modelo (obligatorio salvo en demo)
//   ASISTENTE_LLAVE      llave de la API (opcional en openai: los modelos locales no la piden)
//   ASISTENTE_URL        dirección base de la API (opcional; ver URL_POR_DEFECTO)
//   ASISTENTE_MAX_TOKENS largo máximo de la respuesta (por defecto 800)
//
// "openai" significa "cualquier API compatible con OpenAI Chat Completions":
// OpenAI, OpenRouter, Groq, Together, Mistral, DeepSeek y también modelos
// propios o locales (Ollama, LM Studio, vLLM, llama.cpp server).
//
// Este archivo no importa nada con "@/": así las pruebas (web/tests/asistente.test.ts)
// lo cargan directo con node. Lo que depende del nicho y de la ayuda por
// pantalla se arma en ./contexto.ts.
// ============================================================

export const PROVEEDORES_ASISTENTE = ['openai', 'anthropic', 'gemini', 'demo'] as const
export type ProveedorAsistente = (typeof PROVEEDORES_ASISTENTE)[number] | 'desactivado'

/** Dirección base de cada proveedor cuando no se escribe ASISTENTE_URL. */
export const URL_POR_DEFECTO: Record<'openai' | 'anthropic' | 'gemini', string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  gemini: 'https://generativelanguage.googleapis.com/v1beta',
}

// Límites de la conversación (los revisa el servidor, no solo el navegador).
export const MAX_MENSAJES = 20 // mensajes que acepta la API en una petición
export const MAX_TEXTO = 2000 // caracteres por mensaje
export const MAX_RUTA = 200 // caracteres de la ruta de la pantalla
export const MENSAJES_AL_PROVEEDOR = 12 // solo los últimos se mandan al modelo
export const MAX_TOKENS_POR_DEFECTO = 800
export const TIEMPO_MAXIMO_MS = 30_000

/** Mensaje genérico para la persona cuando el proveedor falla (el detalle va a la consola). */
export const ERROR_PROVEEDOR = 'El asistente no pudo responder. Revisa la configuración del proveedor.'

export type RolMensaje = 'usuario' | 'asistente'
export type MensajeChat = { rol: RolMensaje; texto: string }

export interface VariablesAsistente {
  // Firma de índice: permite pasar process.env completo sin que TypeScript se queje.
  [nombre: string]: string | undefined
  ASISTENTE_PROVEEDOR?: string
  ASISTENTE_MODELO?: string
  ASISTENTE_LLAVE?: string
  ASISTENTE_URL?: string
  ASISTENTE_MAX_TOKENS?: string
}

export interface ConfigAsistente {
  proveedor: ProveedorAsistente
  modelo: string
  /** Llave de la API. Solo se usa en el servidor; nunca se manda al navegador. */
  llave: string
  /** Dirección base, sin "/" al final. */
  url: string
  maxTokens: number
  /** true cuando ya se puede usar (proveedor elegido y con lo obligatorio). */
  listo: boolean
  /** true cuando lo escrito no sale del servidor de la organización (modelo local o demo). */
  local: boolean
  /** Por qué no está listo. Solo menciona NOMBRES de variables, nunca sus valores. */
  aviso: string | null
}

const limpio = (v: string | undefined) => String(v ?? '').trim()

/**
 * ¿La dirección apunta a la misma máquina o a la red interna? Sirve para decir
 * en el aviso "se procesa en el servidor de tu organización" en vez de
 * "se envía al proveedor de IA". Si no se puede leer la URL, se asume externa
 * (el aviso más prudente).
 */
export function esDireccionLocal(url: string): boolean {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, '')
  } catch {
    return false
  }
  if (host === 'localhost' || host === '::1' || host.endsWith('.local') || host.endsWith('.internal')) return true
  // Nombre sin punto: un servicio de la misma red (p. ej. "ollama" en Docker)
  if (!host.includes('.') && !host.includes(':')) return true
  const ip = host.split('.').map(Number)
  if (ip.length !== 4 || ip.some((n) => !Number.isInteger(n))) return false
  const [a, b] = ip
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
}

/**
 * Lee las variables ASISTENTE_* y dice si el asistente se puede usar.
 * Nunca lanza error: con algo mal escrito queda desactivado y con un aviso.
 */
export function leerConfigAsistente(env: VariablesAsistente): ConfigAsistente {
  const elegido = limpio(env.ASISTENTE_PROVEEDOR).toLowerCase()
  const modelo = limpio(env.ASISTENTE_MODELO)
  const llave = limpio(env.ASISTENTE_LLAVE)
  const urlEscrita = limpio(env.ASISTENTE_URL).replace(/\/+$/, '')

  // Largo de respuesta: número entero entre 1 y 8192; si no, el valor por defecto
  const tokens = Number.parseInt(limpio(env.ASISTENTE_MAX_TOKENS), 10)
  const maxTokens = Number.isInteger(tokens) && tokens > 0 ? Math.min(tokens, 8192) : MAX_TOKENS_POR_DEFECTO

  const apagado = (aviso: string | null): ConfigAsistente => ({
    proveedor: 'desactivado', modelo: '', llave: '', url: '', maxTokens, listo: false, local: false, aviso,
  })

  if (elegido === '' || elegido === 'desactivado') return apagado(null)
  if (!(PROVEEDORES_ASISTENTE as readonly string[]).includes(elegido)) {
    return apagado('ASISTENTE_PROVEEDOR solo acepta: desactivado, openai, anthropic, gemini o demo.')
  }
  const proveedor = elegido as (typeof PROVEEDORES_ASISTENTE)[number]

  // demo: no usa red ni modelo; sirve para probar la pantalla y para las pruebas e2e
  if (proveedor === 'demo') {
    return { proveedor, modelo: modelo || 'demo', llave: '', url: '', maxTokens, listo: true, local: true, aviso: null }
  }

  const url = urlEscrita || URL_POR_DEFECTO[proveedor]
  const faltan: string[] = []
  if (!modelo) faltan.push('ASISTENTE_MODELO')
  // Anthropic y Gemini siempre piden llave en su API oficial. Con una
  // ASISTENTE_URL propia (un proxy de tu organización) puede no hacer falta.
  if ((proveedor === 'anthropic' || proveedor === 'gemini') && !llave && !urlEscrita) faltan.push('ASISTENTE_LLAVE')

  let aviso: string | null = faltan.length ? `Falta: ${faltan.join(', ')}.` : null
  if (!/^https?:\/\/[^/\s]+/i.test(url)) aviso = 'ASISTENTE_URL debe empezar con http:// o https://.'

  return { proveedor, modelo, llave, url, maxTokens, listo: aviso === null, local: esDireccionLocal(url), aviso }
}

// ─── Validación de lo que manda el navegador ────────────────────────────────

export type EntradaValida = { ok: true; mensajes: MensajeChat[]; ruta: string | null }
export type EntradaInvalida = { ok: false; error: string }

/**
 * Revisa el cuerpo de la petición: { mensajes: [{ rol, texto }], ruta? }.
 * Reglas: de 1 a 20 mensajes, cada texto con algo escrito y hasta 2000
 * caracteres, el último debe ser de la persona usuaria. `ruta` es opcional
 * (texto de hasta 200 caracteres) y solo sirve para elegir la ayuda de la pantalla.
 */
export function validarMensajes(entrada: unknown): EntradaValida | EntradaInvalida {
  if (!entrada || typeof entrada !== 'object') return { ok: false, error: 'Datos inválidos.' }
  const { mensajes, ruta } = entrada as { mensajes?: unknown; ruta?: unknown }

  if (!Array.isArray(mensajes) || mensajes.length === 0) {
    return { ok: false, error: 'Escribe una pregunta.' }
  }
  if (mensajes.length > MAX_MENSAJES) {
    return { ok: false, error: `La conversación es muy larga (máximo ${MAX_MENSAJES} mensajes). Empieza una nueva.` }
  }

  const limpios: MensajeChat[] = []
  for (const m of mensajes) {
    if (!m || typeof m !== 'object') return { ok: false, error: 'Datos inválidos.' }
    const { rol, texto } = m as { rol?: unknown; texto?: unknown }
    if (rol !== 'usuario' && rol !== 'asistente') return { ok: false, error: 'Datos inválidos.' }
    if (typeof texto !== 'string' || texto.trim() === '') return { ok: false, error: 'Hay un mensaje vacío.' }
    if (texto.length > MAX_TEXTO) {
      return { ok: false, error: `Cada mensaje puede tener hasta ${MAX_TEXTO} caracteres.` }
    }
    limpios.push({ rol, texto: texto.trim() })
  }
  if (limpios[limpios.length - 1].rol !== 'usuario') {
    return { ok: false, error: 'El último mensaje debe ser tu pregunta.' }
  }

  if (ruta !== undefined && ruta !== null && (typeof ruta !== 'string' || ruta.length > MAX_RUTA)) {
    return { ok: false, error: 'Datos inválidos.' }
  }
  return { ok: true, mensajes: limpios, ruta: typeof ruta === 'string' ? ruta : null }
}

/**
 * Deja solo los últimos mensajes que se mandan al modelo. Si el recorte empieza
 * con una respuesta del asistente se quita: algunas APIs (Anthropic) piden que
 * la conversación empiece con la persona.
 */
export function recortarHistorial(mensajes: MensajeChat[], maximo = MENSAJES_AL_PROVEEDOR): MensajeChat[] {
  const ultimos = mensajes.slice(-maximo)
  while (ultimos.length > 0 && ultimos[0].rol === 'asistente') ultimos.shift()
  return ultimos
}

/**
 * La ruta llega del navegador: solo se usa si parece una ruta del panel
 * (letras, números, guiones y diagonales). Así nadie puede colar texto en
 * las instrucciones del modelo por este campo.
 */
export function rutaSegura(ruta: string | null | undefined): string | null {
  if (!ruta) return null
  const sinConsulta = ruta.split(/[?#]/)[0]
  return /^\/[a-z0-9\-/]*$/i.test(sinConsulta) && sinConsulta.length <= MAX_RUTA ? sinConsulta : null
}

// ─── Instrucciones para el modelo ───────────────────────────────────────────

export interface ContextoAsistente {
  /** Nombre del sistema u organización (p. ej. "Consultorio Abierto"). */
  nombre: string
  /** Nicho activo y sus palabras: { 'quien recibe la atención': 'paciente / pacientes', ... }. */
  nicho: { nombre: string; palabras: Record<string, string> }
  /** Pantalla actual (ya revisada con rutaSegura). */
  ruta?: string | null
  /** Rol de la persona en palabras ("coordinación", "terapeuta"...). */
  rol?: string
  /** Ayuda de la pantalla actual (de lib/help-content.ts), si existe. */
  pantalla?: { titulo: string; resumen: string; consejos: string[] } | null
  /** Guía corta de las secciones del panel a las que tiene acceso. */
  secciones?: Array<{ ruta: string; titulo: string; resumen: string }>
}

/** Arma el texto de instrucciones ("system prompt") que se manda al modelo. */
export function instruccionesSistema(c: ContextoAsistente): string {
  const lineas: string[] = [
    `Eres el asistente interno de "${c.nombre}", un sistema para administrar una práctica con citas (${c.nicho.nombre}).`,
    'Ayudas al equipo a usar el panel: explicas pantallas, pasos y estados, y ayudas a redactar textos administrativos (avisos, recordatorios, mensajes).',
    '',
    'Reglas:',
    '- Responde en español claro, breve y amable. Usa texto simple, sin formato Markdown (sin asteriscos ni #); si hace falta una lista, usa guiones.',
    '- No tienes acceso a la base de datos ni a la información de ninguna persona. Si te preguntan por datos concretos (una cita, un pago, un expediente), explica en qué pantalla se consultan.',
    '- Si la persona escribe datos personales de alguien, no los repitas y recuérdale que no hace falta compartirlos aquí.',
    '- No das diagnósticos, tratamientos ni orientación clínica: solo ayudas con el uso del sistema y la parte administrativa.',
    '- No inventes botones, pantallas ni funciones. Si no sabes algo, dilo y sugiere revisar el Centro de ayuda o preguntar a coordinación.',
    '- Usa las palabras del sistema:',
    ...Object.entries(c.nicho.palabras).map(([concepto, palabra]) => `  - ${concepto}: ${palabra}`),
  ]

  if (c.rol) lineas.push('', `La persona que pregunta tiene el rol: ${c.rol}.`)

  const ruta = rutaSegura(c.ruta)
  if (ruta) lineas.push('', `Está en la pantalla ${ruta}.`)
  if (c.pantalla) {
    lineas.push(`Ayuda de esa pantalla — ${c.pantalla.titulo}: ${c.pantalla.resumen}`)
    for (const consejo of c.pantalla.consejos) lineas.push(`  - ${consejo}`)
  }

  if (c.secciones && c.secciones.length > 0) {
    lineas.push('', 'Secciones del panel a las que tiene acceso:')
    for (const s of c.secciones) lineas.push(`- ${s.ruta} (${s.titulo}): ${s.resumen}`)
  }
  return lineas.join('\n')
}

// ─── Petición y respuesta de cada proveedor ─────────────────────────────────

/** Lo necesario para llamar a fetch(url, init). Se arma aparte para poder probarlo. */
export interface PeticionProveedor {
  url: string
  init: { method: 'POST'; headers: Record<string, string>; body: string }
}

/**
 * Arma la petición HTTP para el proveedor configurado.
 * Devuelve null con "demo" o "desactivado" (no hay a quién llamar).
 */
export function armarPeticion(
  config: ConfigAsistente,
  sistema: string,
  mensajes: MensajeChat[],
): PeticionProveedor | null {
  const headers: Record<string, string> = { 'content-type': 'application/json' }

  if (config.proveedor === 'openai') {
    if (config.llave) headers.authorization = `Bearer ${config.llave}`
    const cuerpo: Record<string, unknown> = {
      model: config.modelo,
      messages: [
        { role: 'system', content: sistema },
        ...mensajes.map((m) => ({ role: m.rol === 'usuario' ? 'user' : 'assistant', content: m.texto })),
      ],
    }
    // La API oficial de OpenAI ya no acepta max_tokens en sus modelos de
    // razonamiento; las compatibles (Ollama, Groq, vLLM...) sí lo entienden.
    if (/(^|\.)openai\.com$/i.test(hostDe(config.url))) cuerpo.max_completion_tokens = config.maxTokens
    else cuerpo.max_tokens = config.maxTokens
    return { url: `${config.url}/chat/completions`, init: { method: 'POST', headers, body: JSON.stringify(cuerpo) } }
  }

  if (config.proveedor === 'anthropic') {
    if (config.llave) headers['x-api-key'] = config.llave
    headers['anthropic-version'] = '2023-06-01'
    const cuerpo = {
      model: config.modelo,
      max_tokens: config.maxTokens, // obligatorio en esta API
      system: sistema,
      messages: mensajes.map((m) => ({ role: m.rol === 'usuario' ? 'user' : 'assistant', content: m.texto })),
    }
    return { url: `${config.url}/messages`, init: { method: 'POST', headers, body: JSON.stringify(cuerpo) } }
  }

  if (config.proveedor === 'gemini') {
    if (config.llave) headers['x-goog-api-key'] = config.llave
    const cuerpo = {
      systemInstruction: { parts: [{ text: sistema }] },
      // Gemini llama "model" a las respuestas del asistente
      contents: mensajes.map((m) => ({ role: m.rol === 'usuario' ? 'user' : 'model', parts: [{ text: m.texto }] })),
      generationConfig: { maxOutputTokens: config.maxTokens },
    }
    const url = `${config.url}/models/${encodeURIComponent(config.modelo)}:generateContent`
    return { url, init: { method: 'POST', headers, body: JSON.stringify(cuerpo) } }
  }

  return null
}

function hostDe(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

/**
 * Saca el texto de la respuesta del proveedor. Devuelve null si no vino texto
 * (la API lo trata como error). Quita los bloques <think>…</think> que
 * escriben algunos modelos locales de razonamiento.
 */
export function leerRespuesta(proveedor: ProveedorAsistente, json: unknown): string | null {
  // Cada API devuelve el texto en otro lugar; textoDe junta las partes de texto.
  const j = (json ?? {}) as {
    choices?: Array<{ message?: { content?: unknown } }>
    content?: unknown
    candidates?: Array<{ content?: { parts?: unknown } }>
  }
  let texto = ''
  if (proveedor === 'openai') {
    const contenido = j.choices?.[0]?.message?.content
    // Algunas APIs compatibles devuelven el contenido en partes
    texto = typeof contenido === 'string' ? contenido : textoDe(contenido)
  } else if (proveedor === 'anthropic') {
    texto = textoDe(j.content)
  } else if (proveedor === 'gemini') {
    texto = textoDe(j.candidates?.[0]?.content?.parts)
  }
  texto = texto.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  return texto === '' ? null : texto
}

/** Junta el campo `text` de una lista de partes (ignora imágenes, herramientas, etc.). */
function textoDe(partes: unknown): string {
  if (!Array.isArray(partes)) return ''
  return partes
    .map((p) => (p && typeof p === 'object' && typeof (p as { text?: unknown }).text === 'string' ? (p as { text: string }).text : ''))
    .join('')
}

/** Respuesta fija del modo demo: no usa red ni modelo. */
export function respuestaDemo(pregunta: string): string {
  const recortada = pregunta.length > 200 ? `${pregunta.slice(0, 200)}…` : pregunta
  return (
    'Esta es una respuesta de prueba del asistente (modo demo): no se consultó ningún modelo de IA. ' +
    'Para respuestas reales, configura ASISTENTE_PROVEEDOR con openai, anthropic o gemini.\n\n' +
    `Tu pregunta fue: «${recortada}»`
  )
}

/**
 * Prepara el detalle de un error del proveedor para la consola del servidor:
 * quita la llave si el proveedor la repitió y lo recorta. Nunca incluye lo
 * que escribió la persona (no se pasa a esta función).
 */
export function detalleParaConsola(texto: string, llave: string, maximo = 500): string {
  let limpioTexto = texto
  if (llave) limpioTexto = limpioTexto.split(llave).join('[llave oculta]')
  return limpioTexto.length > maximo ? `${limpioTexto.slice(0, maximo)}…` : limpioTexto
}
