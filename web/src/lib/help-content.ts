// Ayuda por pantalla, indexada por prefijo de ruta y rol.
// La usan HelpButton (ventana emergente) y las páginas del Centro de ayuda.
//
// Las palabras del nicho (paciente, terapeuta, sesión, consultorio...) salen
// del preset activo (src/config/nichos.ts), para que la ayuda diga lo mismo
// que el resto de la pantalla.

import { NICHO, T } from '@/config/nichos'

// Atajos cortos para que las frases de abajo se lean bien.
const persona = T.persona.singular
const personas = T.persona.plural
const Personas = T.persona.Plural
const profesional = T.profesional.singular
const profesionales = T.profesional.plural
const sesion = T.sesion.singular
const sesiones = T.sesion.plural
const sala = T.sala.singular
const salas = T.sala.plural
const Salas = T.sala.Plural
const notas = T.nota.plural
const org = T.organizacion.singular

export type HelpArticle = {
  title: string
  summary: string
  tips: string[]
}

// Route-prefix → role → article
// Most specific prefix wins (checked longest-first at runtime).
export const HELP_REGISTRY: Record<string, Partial<Record<'superadmin' | 'readonly' | 'admin', HelpArticle>>> = {
  '/admin/dashboard': {
    superadmin: {
      title: 'Panel de coordinación',
      summary: `Vista general del estado operativo del día: ${sesiones}, pagos pendientes y alertas del sistema.`,
      tips: [
        'Los KPIs se actualizan en tiempo real desde Supabase.',
        'Las alertas de pago pendiente señalan transferencias sin verificar.',
        'El panel muestra los próximos 7 días de agenda.',
      ],
    },
    readonly: {
      title: 'Panel de lectura',
      summary: 'Vista de solo lectura del calendario y estado general.',
      tips: [
        `No puedes modificar ${sesiones} ni pagos desde este rol.`,
        'Usa el exportador (botón arriba-derecha) para descargar datos.',
      ],
    },
  },
  '/admin/calendario': {
    superadmin: {
      title: `Calendario de ${sesiones}`,
      summary: `Vista semanal de todas las ${sesiones}. Puedes crear ${sesiones} individuales, series recurrentes y eventos de ${sala}.`,
      tips: [
        `"Nueva ${sesion}" crea una ${sesion} única para un día y hora concretos.`,
        '"Agendar recurrente" genera una serie semanal cada N semanas.',
        `Los colores del borde izquierdo identifican a cada ${profesional}.`,
        `Haz clic en una ${sesion} para ver detalle, cancelarla o cancelar la serie.`,
        `Los horarios se ocultan SOLO si ya están ocupados en la elección de ${sala}.`,
        `Los horarios marcados con ⚠ significan que ya hay otra ${sesion} con ese registro de ${profesional} a esa hora. Aún puedes agendarla con confirmación explícita.`,
        `Las ${sesiones} virtuales no compiten por ${sala}: dos ${profesionales} pueden tener ${sesion} virtual al mismo tiempo.`,
      ],
    },
    readonly: {
      title: 'Calendario (solo lectura)',
      summary: `Vista semanal de ${sesiones} y eventos sin posibilidad de edición.`,
      tips: [`Puedes exportar el listado de ${sesiones} con el botón de exportar.`],
    },
  },
  '/admin/pacientes': {
    superadmin: {
      title: Personas,
      summary: `Lista completa de ${personas}. Desde aquí puedes registrar, editar y cerrar procesos.`,
      tips: [
        'El campo "nombre preferido" es el que se muestra en el calendario y confirmaciones.',
        `El estado "${NICHO.estados.discharged}" cierra el ${T.proceso} sin borrar el registro.`,
        `Puedes filtrar por ${profesional} y estado usando los controles superiores.`,
      ],
    },
  },
  '/admin/terapeutas': {
    superadmin: {
      title: T.tituloProfesionales,
      summary: `Gestión de ${profesionales}: datos, cuota, color de identificación y política de saldo.`,
      tips: [
        `El color se muestra en el calendario para identificar ${sesiones} de forma visual.`,
        'La política de saldo define cómo se maneja el adeudo de efectivo en los cortes semanales.',
        '"Arrastrar" acumula el adeudo; "Liquidar" requiere depósito semanal.',
      ],
    },
  },
  '/admin/aprobaciones': {
    superadmin: {
      title: 'Aprobaciones pendientes',
      summary: `Centro de revisión de solicitudes enviadas por ${profesionales}: ${sesiones}, reagendaciones, cierres, pagos y más.`,
      tips: [
        `Las solicitudes de tipo "Serie semanal" muestran un preview de cuántas ${sesiones} se crearán.`,
        'Aprobar un "Registro de pago" crea el pago con el reparto correcto.',
        'Las solicitudes rechazadas quedan en el historial.',
        `Al aprobar una ${sesion}, se descartan automáticamente las solicitudes de reserva de ${sala} para el mismo horario.`,
      ],
    },
  },
  '/admin/pagos': {
    superadmin: {
      title: 'Registro de pagos',
      summary: 'Listado de pagos. Verifica transferencias, revisa repartos y descarga comprobantes.',
      tips: [
        'Los pagos "sin verificar" aparecen con etiqueta naranja: adjunta o marca el comprobante.',
        `El reparto se calcula según la cuota de cada ${persona} y la configuración del sistema.`,
        `Los pagos en efectivo quedan como adeudo de cada ${profesional} hasta el corte.`,
      ],
    },
  },
  '/admin/consultorios': {
    superadmin: {
      title: Salas,
      summary: `Alta y gestión de ${salas}. Cada registro tiene nombre, tipo y configuración de capacidad.`,
      tips: [
        `Desactiva un registro para que no aparezca en el selector de ${sesiones}.`,
        `El tipo (${sala} / usos múltiples) ayuda a filtrar disponibilidad.`,
        `Lo marcado como "Ilimitado" (⊕ en el encabezado) no genera conflictos: varias ${sesiones} pueden darse al mismo tiempo.`,
        `Úsalo para ${salas} virtuales: ahí lo escaso es el tiempo de cada ${profesional}, no el lugar.`,
        `Incluso con capacidad ilimitada, nadie del equipo puede tener dos ${sesiones} encimadas.`,
      ],
    },
    readonly: {
      title: Salas,
      summary: `Vista de ${salas} disponibles.`,
      tips: ['Vista de solo lectura: los cambios requieren rol superadmin.'],
    },
  },
  '/admin/eventos': {
    superadmin: {
      title: 'Eventos del calendario',
      summary: `Eventos que no son ${sesiones} (cierres, talleres, reuniones) y aparecen en el calendario compartido.`,
      tips: [
        `Los eventos públicos son visibles en el calendario de ${profesionales}.`,
        'Usa "Agregar evento" desde el calendario para mayor rapidez.',
      ],
    },
  },
  '/admin/reportes': {
    superadmin: {
      title: 'Reportes',
      summary: `Resúmenes semanales y mensuales: ${sesiones}, ingresos, asistencia y cortes por ${profesional}.`,
      tips: [
        `El corte semanal muestra parte bruta, adeudo de efectivo y neto a depositar por ${profesional}.`,
        'Exporta a CSV desde el botón de exportar en cada sección.',
      ],
    },
    readonly: {
      title: 'Reportes',
      summary: 'Consulta reportes históricos y de estado actual.',
      tips: [`Puedes filtrar por rango de fechas y ${profesional}.`],
    },
  },
  '/admin/simulador': {
    superadmin: {
      title: 'Simulador de bot',
      summary: 'Prueba conversaciones con el bot de WhatsApp sin afectar datos reales.',
      tips: [
        'El simulador usa la misma lógica que el bot en producción.',
        'Prueba casos límite como doble reserva y horarios sin disponibilidad.',
      ],
    },
  },
  '/admin/configuracion': {
    superadmin: {
      title: 'Configuración del sistema',
      summary: 'Parámetros globales: cuota base, umbral de cuota, porcentajes de reparto y políticas de corte.',
      tips: [
        'El "umbral de cuota" determina el reparto de efectivo vs. transferencia.',
        'Los cambios aplican desde el siguiente corte, nunca de forma retroactiva.',
        'Documenta cualquier cambio en el historial de configuración.',
      ],
    },
  },
  '/admin/apariencia': {
    superadmin: {
      title: 'Apariencia',
      summary: 'Colores, fuentes, esquinas y orden de las secciones de inicio del sitio y del panel.',
      tips: [
        'Empieza por un tema y después ajusta los colores uno por uno.',
        'La vista previa muestra los cambios antes de guardar; nada cambia en el sitio hasta que guardas.',
        'Si aparece un aviso de contraste, el texto será difícil de leer: ajusta ese color antes de guardar.',
      ],
    },
  },
  '/admin/usuarios': {
    superadmin: {
      title: 'Cuentas del sistema',
      summary: `Gestión de cuentas de acceso: coordinación (superadmin), ${profesionales} (admin) y lectura (readonly).`,
      tips: [
        `Cada cuenta de ${profesional} debe estar vinculada a su registro en ${T.tituloProfesionales}.`,
        'El rol "readonly" ve el calendario y reportes, pero no puede editar.',
        'Desactiva cuentas en lugar de borrarlas para preservar el historial.',
      ],
    },
  },
  // ── Portal de profesionales (/terapeuta/*) ──────────────────────────────────────────
  '/terapeuta/dashboard': {
    admin: {
      title: 'Mi Dashboard',
      summary: `Resumen personal: ${personas}, ${sesiones} del día, ingresos del mes y alertas de ${notas} pendientes.`,
      tips: [
        `El aviso naranja indica ${sesiones} de este ciclo sin ${notas}. El pago se congela hasta el sábado si no las completas.`,
        'El ingreso del mes refleja tu parte (%) de los pagos registrados.',
        'Puedes cambiar tu política de saldo desde el widget inferior derecho.',
      ],
    },
  },
  '/terapeuta/mi-agenda': {
    admin: {
      title: 'Mi agenda',
      summary: `Calendario personal con todas tus ${sesiones} de los próximos días.`,
      tips: [
        `Las ${sesiones} se muestran en la hora local del negocio.`,
        `Haz clic en una ${sesion} para ver el detalle de ${persona} y de ${sala}.`,
      ],
    },
  },
  '/terapeuta/mis-pacientes': {
    admin: {
      title: `Mis ${Personas}`,
      summary: `Lista de ${personas} a tu cargo. Desde aquí puedes ver historial, registrar pagos y enviar solicitudes.`,
      tips: [
        '"Registrar pago" crea una solicitud de aprobación: el pago se registra cuando coordinación aprueba.',
        `El botón de cierre envía una solicitud formal para cerrar el ${T.proceso}.`,
        `Puedes ver el historial de ${sesiones} y ${notas} de cada ${persona}.`,
      ],
    },
  },
  '/terapeuta/confirmar': {
    admin: {
      title: `Confirmar ${sesiones}`,
      summary: `Marca las ${sesiones} de hoy como Asistió o No asistió y agrega ${notas}.`,
      tips: [
        'Las notas deben tener al menos el mínimo de caracteres configurado (por defecto 100).',
        `Una ${sesion} sin nota dentro del ciclo congela el pago del corte semanal.`,
        `Puedes confirmar ${sesiones} con hasta 24 h de anticipación.`,
      ],
    },
  },
  '/terapeuta/mis-solicitudes': {
    admin: {
      title: 'Mis solicitudes',
      summary: `Envía y rastrea solicitudes que requieren aprobación de coordinación: ${sesiones}, reagendaciones, cierres y pagos.`,
      tips: [
        `"Nueva ${sesion}" solicita crear una ${sesion} individual para alguien de tu lista.`,
        '"Nueva serie" solicita una serie semanal recurrente.',
        'Las solicitudes pendientes se resuelven normalmente en el siguiente día hábil.',
        'Si una solicitud es rechazada, recibirás una notificación con el motivo.',
      ],
    },
  },
  '/terapeuta/consultorios': {
    admin: {
      title: Salas,
      summary: `Vista de ${salas} disponibles.`,
      tips: [`Puedes ver la disponibilidad horaria para planificar ${sesiones}.`],
    },
  },
  '/terapeuta/eventos': {
    admin: {
      title: 'Eventos',
      summary: `Calendario de eventos públicos: cierres, talleres y actividades de la ${org}.`,
      tips: [`Los eventos afectan la disponibilidad de ${salas}: revísalos antes de solicitar una ${sesion}.`],
    },
  },
  '/terapeuta/documentos': {
    admin: {
      title: 'Documentos',
      summary: 'Materiales y documentos disponibles para tu consulta.',
      tips: ['Los documentos nuevos aparecerán aquí cuando coordinación los publique.'],
    },
  },
  '/terapeuta/mi-estadistica': {
    admin: {
      title: 'Mi estadística',
      summary: `Resumen de tu actividad: ${sesiones} por mes, ingresos acumulados y tasas de asistencia.`,
      tips: [
        `El porcentaje de asistencia considera ${sesiones} confirmadas vs. no-show.`,
        'Puedes filtrar por rango de fechas para ver períodos específicos.',
      ],
    },
  },
}

// Devuelve el artículo que mejor coincide con la ruta y el rol.
export function getHelpArticle(
  pathname: string,
  role: 'superadmin' | 'readonly' | 'admin',
): HelpArticle | null {
  const candidates = Object.keys(HELP_REGISTRY)
    .filter((prefix) => pathname.startsWith(prefix))
    .sort((a, b) => b.length - a.length) // longest prefix wins

  for (const prefix of candidates) {
    const article = HELP_REGISTRY[prefix][role]
    if (article) return article
  }
  return null
}
