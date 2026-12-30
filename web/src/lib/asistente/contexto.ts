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
import { crearTraductor, IDIOMA_BASE, IDIOMAS, type Traductor } from '@/lib/idiomas/nucleo'
import { rutaPermitida, rutaSegura, type ContextoAsistente } from './nucleo'

/** Traductor por defecto (pruebas): español con las palabras del nicho. */
const EN_ESPANOL = crearTraductor(IDIOMA_BASE, {}, NICHO)

/** Cómo se llama cada rol en las instrucciones del modelo (las instrucciones van en español). */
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
export function contextoAsistente(rol: UserRole, ruta: string | null, traductor: Traductor = EN_ESPANOL): ContextoAsistente {
  const { t, idioma } = traductor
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
        return a && rutaPermitida(rol, prefijo) ? [{ ruta: prefijo, titulo: t(a.title), resumen: t(a.summary) }] : []
      })
    : [{ ruta: '/calendario', titulo: t('Calendario'), resumen: t('Vista semanal de {sesiones} y eventos. Con "Solicitar evento" se pide un evento que coordinación aprueba.') }]

  return {
    nombre: siteConfig.name,
    // Con "pseudo" (pruebas) o español no hace falta decirle otro idioma
    idioma: idioma === 'pseudo' || idioma === IDIOMA_BASE ? undefined : IDIOMAS[idioma],
    nicho: {
      nombre: NICHO.nombre,
      // Las palabras van en el idioma de la pantalla: son las que la persona ve
      palabras: {
        'quien recibe la atención': t('{persona} / {personas}'),
        'quien da la atención': t('{profesional} / {profesionales}'),
        'la cita': t('{sesion} / {sesiones}'),
        'el lugar': t('{sala} / {salas}'),
        'quien administra': t('{organizacion}'),
        'lo que se escribe después de cada cita': t('{nota}'),
        'el registro de cada persona': t('{expediente}'),
        'estados de la persona atendida': [
          NICHO.estados.active, NICHO.estados.paused, NICHO.estados.discharged, NICHO.estados.archived,
        ].map((estado) => t(estado)).join(', '),
      },
    },
    ruta: rutaLimpia,
    rol: ROL_EN_PALABRAS[rol],
    pantalla: articulo ? { titulo: t(articulo.title), resumen: t(articulo.summary), consejos: articulo.tips.map((consejo) => t(consejo)) } : null,
    secciones,
  }
}

/** Tres preguntas de ejemplo para el chat vacío, según el rol. */
export function sugerenciasAsistente(rol: UserRole, t: Traductor['t']): string[] {
  switch (rol) {
    case 'superadmin':
      return [
        t('¿Cómo registro un pago?'),
        t('¿Qué significa "{estado}"?', { estado: t(NICHO.estados.paused) }),
        t('¿Cómo agendo una serie semanal de {sesiones}?'),
      ]
    case 'admin':
      return [
        t('¿Cómo confirmo las {sesiones} de hoy?'),
        t('¿Qué pasa si no escribo la {nota}?'),
        t('Ayúdame a redactar un recordatorio de {sesion}.'),
      ]
    case 'readonly':
      return [
        t('¿Cómo exporto un reporte?'),
        t('¿Qué muestra el corte semanal?'),
        t('¿Qué puedo hacer con mi rol?'),
      ]
    case 'calendar':
      return [
        t('¿Cómo solicito un evento?'),
        t('¿Quién aprueba mis solicitudes de evento?'),
        t('Ayúdame a redactar un aviso de cierre por vacaciones.'),
      ]
  }
}
