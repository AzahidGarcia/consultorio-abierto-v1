// Ayuda por pantalla, indexada por prefijo de ruta y rol.
// La usan HelpButton (ventana emergente) y las páginas del Centro de ayuda.
//
// Las palabras del nicho ({persona}, {profesional}, {sesion}, {sala}...) salen
// del preset activo (src/config/nichos.ts) y se llenan solas al traducir, para
// que la ayuda diga lo mismo que el resto de la pantalla.
//
// Los textos van marcados con marca(): se traducen al pintarlos, con t(texto).

import { T } from '@/config/nichos'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

export type HelpArticle = {
  title: Texto
  summary: Texto
  tips: Texto[]
}

// Route-prefix → role → article
// Most specific prefix wins (checked longest-first at runtime).
export const HELP_REGISTRY: Record<string, Partial<Record<'superadmin' | 'readonly' | 'admin', HelpArticle>>> = {
  '/admin/dashboard': {
    superadmin: {
      title: marca('Panel de coordinación'),
      summary: marca('Vista general del estado operativo del día: {sesiones}, pagos pendientes y alertas del sistema.'),
      tips: [
        marca('Los KPIs se actualizan en tiempo real desde Supabase.'),
        marca('Las alertas de pago pendiente señalan transferencias sin verificar.'),
        marca('El panel muestra los próximos 7 días de agenda.'),
      ],
    },
    readonly: {
      title: marca('Panel de lectura'),
      summary: marca('Vista de solo lectura del calendario y estado general.'),
      tips: [
        marca('No puedes modificar {sesiones} ni pagos desde este rol.'),
        marca('Usa el exportador (botón arriba-derecha) para descargar datos.'),
      ],
    },
  },
  '/admin/calendario': {
    superadmin: {
      title: marca('Calendario de {sesiones}'),
      summary: marca('Vista semanal de todas las {sesiones}. Puedes crear {sesiones} individuales, series recurrentes y eventos de {sala}.'),
      tips: [
        marca('"Nueva {sesion}" crea una {sesion} única para un día y hora concretos.'),
        marca('"Agendar recurrente" genera una serie semanal cada N semanas.'),
        marca('Los colores del borde izquierdo identifican a cada {profesional}.'),
        marca('Haz clic en una {sesion} para ver detalle, cancelarla o cancelar la serie.'),
        marca('Los horarios se ocultan SOLO si ya están ocupados en la elección de {sala}.'),
        marca('Los horarios marcados con ⚠ significan que ya hay otra {sesion} con ese registro de {profesional} a esa hora. Aún puedes agendarla con confirmación explícita.'),
        marca('Las {sesiones} virtuales no compiten por {sala}: dos {profesionales} pueden tener {sesion} virtual al mismo tiempo.'),
      ],
    },
    readonly: {
      title: marca('Calendario (solo lectura)'),
      summary: marca('Vista semanal de {sesiones} y eventos sin posibilidad de edición.'),
      tips: [marca('Puedes exportar el listado de {sesiones} con el botón de exportar.')],
    },
  },
  '/admin/pacientes': {
    superadmin: {
      title: marca('{Personas}'),
      summary: marca('Lista completa de {personas}. Desde aquí puedes registrar, editar y cerrar procesos.'),
      tips: [
        marca('El campo "nombre preferido" es el que se muestra en el calendario y confirmaciones.'),
        marca('El estado "{estadoAlta}" cierra el {proceso} sin borrar el registro.'),
        marca('Puedes filtrar por {profesional} y estado usando los controles superiores.'),
      ],
    },
  },
  '/admin/terapeutas': {
    superadmin: {
      title: marca(T.tituloProfesionales),
      summary: marca('Gestión de {profesionales}: datos, cuota, color de identificación y política de saldo.'),
      tips: [
        marca('El color se muestra en el calendario para identificar {sesiones} de forma visual.'),
        marca('La política de saldo define cómo se maneja el adeudo de efectivo en los cortes semanales.'),
        marca('"Arrastrar" acumula el adeudo; "Liquidar" requiere depósito semanal.'),
      ],
    },
  },
  '/admin/aprobaciones': {
    superadmin: {
      title: marca('Aprobaciones pendientes'),
      summary: marca('Centro de revisión de solicitudes enviadas por {profesionales}: {sesiones}, reagendaciones, cierres, pagos y más.'),
      tips: [
        marca('Las solicitudes de tipo "Serie semanal" muestran un preview de cuántas {sesiones} se crearán.'),
        marca('Aprobar un "Registro de pago" crea el pago con el reparto correcto.'),
        marca('Las solicitudes rechazadas quedan en el historial.'),
        marca('Al aprobar una {sesion}, se descartan automáticamente las solicitudes de reserva de {sala} para el mismo horario.'),
      ],
    },
  },
  '/admin/pagos': {
    superadmin: {
      title: marca('Registro de pagos'),
      summary: marca('Listado de pagos. Verifica transferencias, revisa repartos y descarga comprobantes.'),
      tips: [
        marca('Los pagos "sin verificar" aparecen con etiqueta naranja: adjunta o marca el comprobante.'),
        marca('El reparto se calcula según la cuota de cada {persona} y la configuración del sistema.'),
        marca('Los pagos en efectivo quedan como adeudo de cada {profesional} hasta el corte.'),
      ],
    },
  },
  '/admin/consultorios': {
    superadmin: {
      title: marca('{Salas}'),
      summary: marca('Alta y gestión de {salas}. Cada registro tiene nombre, tipo y configuración de capacidad.'),
      tips: [
        marca('Desactiva un registro para que no aparezca en el selector de {sesiones}.'),
        marca('El tipo ({sala} / usos múltiples) ayuda a filtrar disponibilidad.'),
        marca('Lo marcado como "Ilimitado" (⊕ en el encabezado) no genera conflictos: varias {sesiones} pueden darse al mismo tiempo.'),
        marca('Úsalo para {salas} virtuales: ahí lo escaso es el tiempo de cada {profesional}, no el lugar.'),
        marca('Incluso con capacidad ilimitada, nadie del equipo puede tener dos {sesiones} encimadas.'),
      ],
    },
    readonly: {
      title: marca('{Salas}'),
      summary: marca('Vista de {salas} disponibles.'),
      tips: [marca('Vista de solo lectura: los cambios requieren rol superadmin.')],
    },
  },
  '/admin/eventos': {
    superadmin: {
      title: marca('Eventos del calendario'),
      summary: marca('Eventos que no son {sesiones} (cierres, talleres, reuniones) y aparecen en el calendario compartido.'),
      tips: [
        marca('Los eventos públicos son visibles en el calendario de {profesionales}.'),
        marca('Usa "Agregar evento" desde el calendario para mayor rapidez.'),
      ],
    },
  },
  // Lo que dice esta ayuda debe coincidir con app/(admin)/admin/reportes/page.tsx:
  // periodos fijos (mes, trimestre, año), sin semana ni filtros ni botón de exportar.
  '/admin/reportes': {
    superadmin: {
      title: marca('Reportes'),
      summary: marca('Ingresos y {sesiones} atendidas del mes en curso, el trimestre y el año, más gráficas por {profesional}, de {personas} y de ingresos.'),
      tips: [
        marca('Los periodos son fijos: no hay vista por semana ni filtro por fechas o por {profesional}.'),
        marca('El corte semanal (parte bruta, adeudo de efectivo y neto a depositar) está en Pagos, donde puedes filtrar por periodo y por {profesional}.'),
        marca('Esta pantalla no exporta: cada pantalla con datos trae su propio botón de exportar.'),
      ],
    },
    readonly: {
      title: marca('Reportes'),
      summary: marca('Cifras del mes en curso, el trimestre y el año, sin datos personales.'),
      tips: [marca('Los periodos son fijos: no hay vista por semana ni filtro por fechas o por {profesional}.')],
    },
  },
  '/admin/simulador': {
    superadmin: {
      title: marca('Simulador de bot'),
      summary: marca('Prueba conversaciones con el bot de WhatsApp sin afectar datos reales.'),
      tips: [
        marca('El simulador usa la misma lógica que el bot en producción.'),
        marca('Prueba casos límite como doble reserva y horarios sin disponibilidad.'),
      ],
    },
  },
  '/admin/configuracion': {
    superadmin: {
      title: marca('Configuración del sistema'),
      summary: marca('Parámetros globales: cuota base, umbral de cuota, porcentajes de reparto y políticas de corte.'),
      tips: [
        marca('El "umbral de cuota" determina el reparto de efectivo vs. transferencia.'),
        marca('Los cambios aplican desde el siguiente corte, nunca de forma retroactiva.'),
        marca('Documenta cualquier cambio en el historial de configuración.'),
        marca('El idioma general es el de quien no ha elegido uno y el de los mensajes que se preparan para otras personas.'),
      ],
    },
  },
  '/admin/apariencia': {
    superadmin: {
      title: marca('Apariencia'),
      summary: marca('Colores, fuentes, esquinas y orden de las secciones de inicio del sitio y del panel.'),
      tips: [
        marca('Empieza por un tema y después ajusta los colores uno por uno.'),
        marca('La vista previa muestra los cambios antes de guardar; nada cambia en el sitio hasta que guardas.'),
        marca('Si aparece un aviso de contraste, el texto será difícil de leer: ajusta ese color antes de guardar.'),
      ],
    },
  },
  '/admin/usuarios': {
    superadmin: {
      title: marca('Cuentas del sistema'),
      summary: marca('Gestión de cuentas de acceso: coordinación (superadmin), {profesionales} (admin) y lectura (readonly).'),
      tips: [
        marca('Cada cuenta de {profesional} debe estar vinculada a su registro en {tituloProfesionales}.'),
        marca('El rol "readonly" solo ve Reportes y no puede editar.'),
        marca('Desactiva cuentas en lugar de borrarlas para preservar el historial.'),
        marca('Elige el idioma de la cuenta al crearla para que la persona entre en su idioma desde el primer día.'),
      ],
    },
  },
  // ── Portal de profesionales (/terapeuta/*) ──────────────────────────────────────────
  '/terapeuta/dashboard': {
    admin: {
      title: marca('Mi Dashboard'),
      summary: marca('Resumen personal: {personas}, {sesiones} del día, ingresos del mes y alertas de {notas} pendientes.'),
      tips: [
        marca('El aviso naranja indica {sesiones} de este ciclo sin {notas}. El pago se congela hasta el sábado si no las completas.'),
        marca('El ingreso del mes refleja tu parte (%) de los pagos registrados.'),
        marca('Puedes cambiar tu política de saldo desde el widget inferior derecho.'),
      ],
    },
  },
  '/terapeuta/mi-agenda': {
    admin: {
      title: marca('Mi agenda'),
      summary: marca('Calendario personal con todas tus {sesiones} de los próximos días.'),
      tips: [
        marca('Las {sesiones} se muestran en la hora local del negocio.'),
        marca('Haz clic en una {sesion} para ver el detalle de {persona} y de {sala}.'),
      ],
    },
  },
  '/terapeuta/mis-pacientes': {
    admin: {
      title: marca('Mis {Personas}'),
      summary: marca('Lista de {personas} a tu cargo. Desde aquí puedes ver historial, registrar pagos y enviar solicitudes.'),
      tips: [
        marca('"Registrar pago" crea una solicitud de aprobación: el pago se registra cuando coordinación aprueba.'),
        marca('El botón de cierre envía una solicitud formal para cerrar el {proceso}.'),
        marca('Puedes ver el historial de {sesiones} y {notas} de cada {persona}.'),
      ],
    },
  },
  '/terapeuta/confirmar': {
    admin: {
      title: marca('Confirmar {sesiones}'),
      summary: marca('Marca las {sesiones} de hoy como Asistió o No asistió y agrega {notas}.'),
      tips: [
        marca('Las notas deben tener al menos el mínimo de caracteres configurado (por defecto 100).'),
        marca('Una {sesion} sin nota dentro del ciclo congela el pago del corte semanal.'),
        marca('Puedes confirmar {sesiones} con hasta 24 h de anticipación.'),
      ],
    },
  },
  '/terapeuta/mis-solicitudes': {
    admin: {
      title: marca('Mis solicitudes'),
      summary: marca('Envía y rastrea solicitudes que requieren aprobación de coordinación: {sesiones}, reagendaciones, cierres y pagos.'),
      tips: [
        marca('"Nueva {sesion}" solicita crear una {sesion} individual para alguien de tu lista.'),
        marca('"Nueva serie" solicita una serie semanal recurrente.'),
        marca('Las solicitudes pendientes se resuelven normalmente en el siguiente día hábil.'),
        marca('Si una solicitud es rechazada, recibirás una notificación con el motivo.'),
      ],
    },
  },
  '/terapeuta/consultorios': {
    admin: {
      title: marca('{Salas}'),
      summary: marca('Vista de {salas} disponibles.'),
      tips: [marca('Puedes ver la disponibilidad horaria para planificar {sesiones}.')],
    },
  },
  '/terapeuta/eventos': {
    admin: {
      title: marca('Eventos'),
      summary: marca('Calendario de eventos públicos: cierres, talleres y actividades de la {organizacion}.'),
      tips: [marca('Los eventos afectan la disponibilidad de {salas}: revísalos antes de solicitar una {sesion}.')],
    },
  },
  '/terapeuta/documentos': {
    admin: {
      title: marca('Documentos'),
      summary: marca('Materiales y documentos disponibles para tu consulta.'),
      tips: [marca('Los documentos nuevos aparecerán aquí cuando coordinación los publique.')],
    },
  },
  '/terapeuta/mi-estadistica': {
    admin: {
      title: marca('Mi estadística'),
      summary: marca('Resumen de tu actividad: {sesiones} por mes, ingresos acumulados y tasas de asistencia.'),
      tips: [
        marca('El porcentaje de asistencia considera {sesiones} confirmadas vs. no-show.'),
        marca('Puedes filtrar por rango de fechas para ver períodos específicos.'),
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
