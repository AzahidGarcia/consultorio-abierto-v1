// ============================================================
// POST /api/asistente — una respuesta del asistente de IA del panel.
//
// Cuerpo: { mensajes: [{ rol: 'usuario' | 'asistente', texto }], ruta? }
// Respuesta: { texto } o { error } con un mensaje entendible.
//
// Seguridad:
//  - Solo cuentas activas del equipo (cualquier rol con sesión).
//  - Límite de 20 mensajes por minuto por persona.
//  - La llave del proveedor vive solo aquí (variables de entorno del servidor).
//  - No se consulta la base de datos ni se guarda la conversación: el
//    contenido de los mensajes no va a la bitácora ni a la consola.
// Las reglas puras están en src/lib/asistente/nucleo.ts.
// ============================================================

import { NextResponse, type NextRequest } from 'next/server'
import { getProfile } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import {
  ERROR_PROVEEDOR,
  TIEMPO_MAXIMO_MS,
  armarPeticion,
  detalleParaConsola,
  instruccionesSistema,
  leerConfigAsistente,
  leerRespuesta,
  recortarHistorial,
  respuestaDemo,
  validarMensajes,
} from '@/lib/asistente/nucleo'
import { contextoAsistente } from '@/lib/asistente/contexto'
import type { UserRole } from '@/types/database'

export const dynamic = 'force-dynamic'

// Todo el personal con sesión puede usarlo (no hay cuentas de pacientes en el panel).
const ROLES_EQUIPO: UserRole[] = ['superadmin', 'admin', 'readonly', 'calendar']

export async function POST(request: NextRequest) {
  // 1) ¿Quién pregunta?
  const profile = await getProfile()
  if (!profile) return NextResponse.json({ error: 'Inicia sesión.' }, { status: 401 })
  if (!profile.is_active || !ROLES_EQUIPO.includes(profile.role)) {
    return NextResponse.json({ error: 'No tienes acceso al asistente.' }, { status: 403 })
  }

  // 2) ¿Está encendido?
  const config = leerConfigAsistente(process.env)
  if (!config.listo) {
    return NextResponse.json(
      { error: 'El asistente no está activado. Pide a quien administra el sistema que lo configure.' },
      { status: 503 },
    )
  }

  // 3) Límite de uso por persona (en memoria: en serverless cuenta por instancia)
  const rl = rateLimit({ key: `asistente:${profile.user_id}`, max: 20, windowMs: 60_000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Vas muy rápido. Espera un minuto y vuelve a preguntar.' }, { status: 429 })
  }

  // 4) Validar lo que llegó del navegador
  let cuerpo: unknown
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  }
  const entrada = validarMensajes(cuerpo)
  if (!entrada.ok) return NextResponse.json({ error: entrada.error }, { status: 400 })

  // Modo demo: respuesta fija, sin red (para probar la pantalla y en el CI)
  if (config.proveedor === 'demo') {
    return NextResponse.json({ texto: respuestaDemo(entrada.mensajes[entrada.mensajes.length - 1].texto) })
  }

  // 5) Armar la petición: instrucciones con el contexto de la pantalla + últimos mensajes
  const sistema = instruccionesSistema(contextoAsistente(profile.role, entrada.ruta))
  const peticion = armarPeticion(config, sistema, recortarHistorial(entrada.mensajes))
  if (!peticion) return NextResponse.json({ error: ERROR_PROVEEDOR }, { status: 500 })

  // 6) Llamar al proveedor con tiempo máximo de 30 s
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS)
  try {
    const res = await fetch(peticion.url, { ...peticion.init, signal: control.signal, cache: 'no-store' })
    if (!res.ok) {
      // Solo el estado y el mensaje del proveedor, sin la llave ni lo que escribió la persona
      const detalle = detalleParaConsola(await res.text().catch(() => ''), config.llave)
      console.error(`[asistente] ${config.proveedor} respondió ${res.status}: ${detalle}`)
      return NextResponse.json({ error: ERROR_PROVEEDOR }, { status: 502 })
    }
    const texto = leerRespuesta(config.proveedor, await res.json())
    if (!texto) {
      console.error(`[asistente] ${config.proveedor} respondió sin texto`)
      return NextResponse.json({ error: ERROR_PROVEEDOR }, { status: 502 })
    }
    return NextResponse.json({ texto })
  } catch (e) {
    const motivo = control.signal.aborted ? 'tardó más de 30 s' : detalleParaConsola(String(e), config.llave)
    console.error(`[asistente] no se pudo llamar a ${config.proveedor}: ${motivo}`)
    return NextResponse.json({ error: ERROR_PROVEEDOR }, { status: 502 })
  } finally {
    clearTimeout(reloj)
  }
}
