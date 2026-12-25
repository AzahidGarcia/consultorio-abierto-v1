// ============================================================
// POST /api/asistente — una respuesta del asistente de IA del panel.
//
// Cuerpo: { mensajes: [{ rol: 'usuario' | 'asistente', texto }], ruta? }
// Respuesta: { texto } o { error } con un mensaje entendible.
//
// Seguridad (cada punto tiene prueba en web/tests/asistente*.test.ts o en
// e2e/pruebas/27-asistente.spec.ts):
//  - Sin acciones: el asistente solo responde texto; no tiene herramientas,
//    no lee la base de datos y no guarda la conversación (cada petición trae
//    su propio historial; no hay memoria compartida entre personas).
//  - Solo cuentas activas del equipo. El rol, el proveedor, el modelo, la URL
//    y las instrucciones salen de la sesión y de las variables de entorno,
//    nunca del cuerpo de la petición.
//  - Origin ajeno → 403 (CSRF). Sin JSON → 415. Cuerpo de más de 64 KB → 413
//    (se revisa el encabezado y el tamaño real). 20 mensajes por minuto por
//    persona (user_id) → 429. Tope de tokens y 30 s de tiempo máximo.
//  - Todas las respuestas llevan Cache-Control: no-store (nada se guarda en
//    cachés del navegador ni de proxies).
//  - La llave del proveedor vive solo aquí; el contenido de los mensajes no
//    va a la bitácora ni a la consola.
// Las reglas puras están en src/lib/asistente/nucleo.ts.
// ============================================================

import { NextResponse, type NextRequest } from 'next/server'
import { getProfile } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import {
  ERROR_PROVEEDOR,
  MAX_CUERPO_BYTES,
  MAX_MENSAJES,
  MAX_TEXTO,
  TIEMPO_MAXIMO_MS,
  armarPeticion,
  detalleParaConsola,
  esContenidoJson,
  instruccionesSistema,
  leerConfigAsistente,
  leerRespuesta,
  leerTextoConLimite,
  origenPermitido,
  recortarHistorial,
  respuestaDemo,
  validarMensajes,
} from '@/lib/asistente/nucleo'
import { contextoAsistente } from '@/lib/asistente/contexto'
import type { UserRole } from '@/types/database'
import { getT } from '@/lib/idiomas/servidor'

export const dynamic = 'force-dynamic'

// Todo el personal con sesión puede usarlo (no hay cuentas de pacientes en el panel).
const ROLES_EQUIPO: UserRole[] = ['superadmin', 'admin', 'readonly', 'calendar']

/** Respuesta JSON que nunca se guarda en caché (puede llevar texto privado). */
function responder(cuerpo: { texto: string } | { error: string }, status = 200) {
  return NextResponse.json(cuerpo, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

export async function POST(request: NextRequest) {
  const traductor = await getT()
  const { t } = traductor
  // 1) Revisiones baratas, antes de tocar la sesión o el cuerpo
  //    a) CSRF: si el navegador dice de dónde viene, debe ser este mismo sitio
  const hostsDelSitio = [request.headers.get('host'), request.headers.get('x-forwarded-host'), request.nextUrl.host]
  if (!origenPermitido(request.headers.get('origin'), hostsDelSitio)) {
    return responder({ error: t('Origen no permitido.') }, 403)
  }
  //    b) Solo JSON
  if (!esContenidoJson(request.headers.get('content-type'))) {
    return responder({ error: t('Envía los datos como JSON.') }, 415)
  }
  //    c) Tamaño declarado (el real se revisa al leer, en el paso 5)
  const declarado = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declarado) && declarado > MAX_CUERPO_BYTES) {
    return responder({ error: t('El mensaje es demasiado grande.') }, 413)
  }

  // 2) ¿Quién pregunta? El rol sale de la sesión, nunca del cuerpo.
  const profile = await getProfile()
  if (!profile) return responder({ error: t('Inicia sesión.') }, 401)
  if (!profile.is_active || !ROLES_EQUIPO.includes(profile.role)) {
    return responder({ error: t('No tienes acceso al asistente.') }, 403)
  }

  // 3) ¿Está encendido? (proveedor, modelo, URL y llave: solo variables de entorno)
  const config = leerConfigAsistente(process.env)
  if (!config.listo) {
    return responder(
      { error: t('El asistente no está activado. Pide a quien administra el sistema que lo configure.') },
      503,
    )
  }

  // 4) Límite de uso por persona (en memoria: en serverless cuenta por instancia)
  const rl = rateLimit({ key: `asistente:${profile.user_id}`, max: 20, windowMs: 60_000 })
  if (!rl.ok) {
    return responder({ error: t('Vas muy rápido. Espera un minuto y vuelve a preguntar.') }, 429)
  }

  // 5) Leer y validar lo que llegó del navegador (máximo 64 KB reales)
  const crudo = await leerTextoConLimite(request, MAX_CUERPO_BYTES).catch(() => null)
  if (crudo === null) return responder({ error: t('El mensaje es demasiado grande.') }, 413)
  let cuerpo: unknown
  try {
    cuerpo = JSON.parse(crudo)
  } catch {
    return responder({ error: t('Datos inválidos.') }, 400)
  }
  // Solo se usan `mensajes` y `ruta`; cualquier otro campo se ignora
  const entrada = validarMensajes(cuerpo)
  if (!entrada.ok) return responder({ error: t(entrada.error, { mensajes: MAX_MENSAJES, caracteres: MAX_TEXTO }) }, 400)

  // Modo demo: respuesta fija, sin red (para probar la pantalla y en el CI)
  if (config.proveedor === 'demo') {
    return responder({ texto: respuestaDemo(entrada.mensajes[entrada.mensajes.length - 1].texto, t) })
  }

  // 6) Armar la petición: instrucciones con el contexto del ROL y la pantalla + últimos mensajes
  const sistema = instruccionesSistema(contextoAsistente(profile.role, entrada.ruta, traductor))
  const peticion = armarPeticion(config, sistema, recortarHistorial(entrada.mensajes))
  if (!peticion) return responder({ error: t(ERROR_PROVEEDOR) }, 500)

  // 7) Llamar al proveedor con tiempo máximo de 30 s
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS)
  try {
    const res = await fetch(peticion.url, { ...peticion.init, signal: control.signal, cache: 'no-store' })
    if (!res.ok) {
      // Solo el estado y el mensaje del proveedor, sin la llave ni lo que escribió la persona
      const detalle = detalleParaConsola(await res.text().catch(() => ''), config.llave)
      console.error(`[asistente] ${config.proveedor} respondió ${res.status}: ${detalle}`)
      return responder({ error: t(ERROR_PROVEEDOR) }, 502)
    }
    // Solo se lee texto: si el modelo pidiera usar una herramienta, se ignora
    const texto = leerRespuesta(config.proveedor, await res.json())
    if (!texto) {
      console.error(`[asistente] ${config.proveedor} respondió sin texto`)
      return responder({ error: t(ERROR_PROVEEDOR) }, 502)
    }
    return responder({ texto })
  } catch (e) {
    const motivo = control.signal.aborted ? 'tardó más de 30 s' : detalleParaConsola(String(e), config.llave)
    console.error(`[asistente] no se pudo llamar a ${config.proveedor}: ${motivo}`)
    return responder({ error: t(ERROR_PROVEEDOR) }, 502)
  } finally {
    clearTimeout(reloj)
  }
}
