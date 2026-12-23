// ============================================================
// Contexto del asistente: lo que el modelo sabe del sistema.
//
// Junta el nombre del sistema, las palabras del nicho activo
// (src/config/nichos.ts) y la ayuda por pantalla (src/lib/help-content.ts).
// Nada de esto sale de la base de datos: son textos fijos del sistema, así
// que el modelo nunca recibe información de personas atendidas.
//
// Las reglas puras (validar, armar la petición, leer la respuesta) viven en
// ./nucleo.ts; este archivo solo adapta los textos del sistema.
// ============================================================

import { NICHO, T } from '@/config/nichos'
import { siteConfig } from '@/config/site'
import { HELP_REGISTRY, getHelpArticle } from '@/lib/help-content'
import type { UserRole } from '@/types/database'
import { rutaPermitida, rutaSegura, type ContextoAsistente } from './nucleo'

/** Cómo se llama cada rol en las instrucciones del modelo. */
const ROL_EN_PALABRAS: Record<UserRole, string> = {
  superadmin: 'coordinación (administra todo el panel)',
  readonly: 'solo lectura (solo ve los reportes, no puede editar)',
  admin: `${T.profesional.singular} (portal de ${T.profesional.plural}: su agenda, sus ${T.persona.plural} y sus solicitudes)`,
  calendar: 'solo calendario (ve el calendario y solicita eventos para que coordinación los apruebe)',
}

/** La ayuda por pantalla usa 'superadmin' | 'readonly' | 'admin'; calendario no tiene. */
function rolDeAyuda(rol: UserRole): 'superadmin' | 'readonly' | 'admin' | null {
  return rol === 'calendar' ? null : rol
}

/**
 * Arma el contexto para instruccionesSistema() según el rol y la pantalla.
 *
 * El rol viene SIEMPRE de la sesión (getProfile en la API), nunca del
 * navegador. El modelo solo recibe la guía de las pantallas que ese rol puede
 * abrir (RUTAS_POR_ROL en nucleo.ts, copia de src/proxy.ts): una profesional
 * no recibe /admin/*, solo lectura solo recibe reportes y calendario solo
 * /calendario. Si la ruta que manda el navegador no es de su rol, se ignora.
 */
export function contextoAsistente(rol: UserRole, ruta: string | null): ContextoAsistente {
  const rolAyuda = rolDeAyuda(rol)
  const rutaRevisada = rutaSegura(ruta)
  const rutaLimpia = rutaRevisada && rutaPermitida(rol, rutaRevisada) ? rutaRevisada : null

  // Ayuda de la pantalla actual (la misma que muestra el botón "?")
  const articulo = rolAyuda && rutaLimpia ? getHelpArticle(rutaLimpia, rolAyuda) : null

  // Guía corta: las pantallas con ayuda para este rol que además puede abrir
  // (la ayuda de "solo lectura" describe pantallas que proxy.ts ya no le deja ver)
  const secciones = rolAyuda
    ? Object.entries(HELP_REGISTRY).flatMap(([prefijo, porRol]) => {
        const a = porRol[rolAyuda]
        return a && rutaPermitida(rol, prefijo) ? [{ ruta: prefijo, titulo: a.title, resumen: a.summary }] : []
      })
    : [{ ruta: '/calendario', titulo: 'Calendario', resumen: `Vista semanal de ${T.sesion.plural} y eventos. Con "Solicitar evento" se pide un evento que coordinación aprueba.` }]

  return {
    nombre: siteConfig.name,
    nicho: {
      nombre: NICHO.nombre,
      palabras: {
        'quien recibe la atención': `${T.persona.singular} / ${T.persona.plural}`,
        'quien da la atención': `${T.profesional.singular} / ${T.profesional.plural}`,
        'la cita': `${T.sesion.singular} / ${T.sesion.plural}`,
        'el lugar': `${T.sala.singular} / ${T.sala.plural}`,
        'quien administra': T.organizacion.singular,
        'lo que se escribe después de cada cita': T.nota.singular,
        'el registro de cada persona': T.expediente.singular,
        'estados de la persona atendida': [
          NICHO.estados.active, NICHO.estados.paused, NICHO.estados.discharged, NICHO.estados.archived,
        ].join(', '),
      },
    },
    ruta: rutaLimpia,
    rol: ROL_EN_PALABRAS[rol],
    pantalla: articulo ? { titulo: articulo.title, resumen: articulo.summary, consejos: articulo.tips } : null,
    secciones,
  }
}

/** Tres preguntas de ejemplo para el chat vacío, según el rol. */
export function sugerenciasAsistente(rol: UserRole): string[] {
  switch (rol) {
    case 'superadmin':
      return [
        '¿Cómo registro un pago?',
        `¿Qué significa "${NICHO.estados.paused}"?`,
        `¿Cómo agendo una serie semanal de ${T.sesion.plural}?`,
      ]
    case 'admin':
      return [
        `¿Cómo confirmo las ${T.sesion.plural} de hoy?`,
        `¿Qué pasa si no escribo la ${T.nota.singular}?`,
        `Ayúdame a redactar un recordatorio de ${T.sesion.singular}.`,
      ]
    case 'readonly':
      return [
        '¿Cómo exporto un reporte?',
        '¿Qué muestra el corte semanal?',
        '¿Qué puedo hacer con mi rol?',
      ]
    case 'calendar':
      return [
        '¿Cómo solicito un evento?',
        '¿Quién aprueba mis solicitudes de evento?',
        'Ayúdame a redactar un aviso de cierre por vacaciones.',
      ]
  }
}
