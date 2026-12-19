// Fuente única de los textos visibles del sistema.
//
// Las palabras que cambian según el tipo de práctica (paciente, terapeuta,
// sesión, consultorio...) salen del preset activo en src/config/nichos.ts
// (variable NEXT_PUBLIC_NICHO). Aquí solo se arman las frases.
//
// Para no romper imports, los nombres de cada export y sus claves son los
// mismos de siempre. Los valores que dependen del nicho ahora son `string`
// (antes eran literales fijos con `as const`).
//
// Regla de redacción: las frases evitan artículos junto a persona,
// profesional, sala y expediente ("Selecciona paciente", no "Selecciona la
// paciente"), para que funcionen con cualquier palabra del preset.

import { NICHO, T } from '@/config/nichos'

/** Pone en mayúscula la primera letra de un texto. */
export function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// ── Términos de entidades ──────────────────────────────────────
export const ENTITY = {
  patient:    T.persona.singular,
  Patient:    T.persona.Singular,
  patients:   T.persona.plural,
  Patients:   T.persona.Plural,
  therapist:  T.profesional.singular,
  Therapist:  T.profesional.Singular,
  therapists: T.profesional.plural,
  Therapists: T.tituloProfesionales,
  session:  T.sesion.singular,
  Session:  T.sesion.Singular,
  sessions: T.sesion.plural,
  Sessions: T.sesion.Plural,
  room:  T.sala.singular,
  Room:  T.sala.Singular,
  rooms: T.sala.plural,
  Rooms: T.sala.Plural,
  // Nuevos: organización, nota de seguimiento y expediente
  organization:  T.organizacion.singular,
  Organization:  T.organizacion.Singular,
  note:          T.nota.singular,
  Note:          T.nota.Singular,
  notes:         T.nota.plural,
  Notes:         T.nota.Plural,
  record:        T.expediente.singular,
  Record:        T.expediente.Singular,
  records:       T.expediente.plural,
  Records:       T.expediente.Plural,
}

// ── Estados de la persona atendida ─────────────────────────────
export const PATIENT_STATUS_LABEL = {
  active:     NICHO.estados.active,
  paused:     NICHO.estados.paused,
  discharged: NICHO.estados.discharged,
  archived:   NICHO.estados.archived,
}

// ── Estados de la sesión (la palabra sesión siempre es femenina) ──
export const SESSION_STATUS_LABEL = {
  scheduled:        'Agendada',
  confirmed:        'Confirmada',
  attended:         'Asistió',
  no_show:          'No asistió',
  cancelled:        'Cancelada',
  cancelled_free:   'Cancelada',
  cancelled_billed: 'Cancelada · cobro',
  rescheduled:      'Reagendada',
} as const

// ── Estados de aprobación ──────────────────────────────────────
export const APPROVAL_STATUS_LABEL = {
  pending:   'Pendiente',
  approved:  'Aprobada',
  rejected:  'Rechazada',
  cancelled: 'Cancelada',
} as const

// ── Tipos de aprobación ────────────────────────────────────────
export const APPROVAL_TYPE_LABEL = {
  reschedule_once:         'Reagendar única vez',
  reschedule_permanent:    'Reagendar permanente',
  patient_discharge:       NICHO.estados.solicitudAlta,
  fee_change:              'Cambio de cuota',
  cancellation:            'Cancelación',
  new_patient:             `Registro de ${T.persona.singular}`,
  room_reservation:        `Reserva de ${T.sala.singular}`,
  patient_edit:            `Edición de ${T.expediente.singular}`,
  private_session_request: `${T.sesion.Singular} privada`,
  session_request:         `${T.sesion.Singular} individual`,
  recurrence_request:      'Serie semanal',
  payment_request:         'Registro de pago',
  therapist_change:        `Cambio de ${T.profesional.singular}`,
  calendar_event_request:  'Solicitud de evento',
}

// ── Política de saldo ──────────────────────────────────────────
export const BALANCE_POLICY_LABEL = {
  arrastrar: 'Arrastrar saldo',
  liquidar:  'Liquidar semanalmente',
} as const

// ── Frecuencia de sesiones ─────────────────────────────────────
export const FREQ_LABEL = {
  weekly:      'Semanal',
  biweekly:    'Quincenal',
  twice_weekly: 'Dos veces/sem.',
  monthly:     'Mensual',
  custom:      'Personalizada',
} as const

// ── Roles ──────────────────────────────────────────────────────
export const ROLE_LABEL = {
  superadmin:    'Superadmin',
  admin:         T.profesional.Singular,
  readonly:      'Sólo lectura',
  calendar:      'Solo calendario',
  admin_display: `${T.profesional.Singular} (admin)`,
}

// ── Encabezados de secciones del menú ──────────────────────────
export const NAV_SECTION = {
  clinical:  'Atención',
  operation: 'Operación',
  system:    'Sistema',
  config:    'Configuración',
} as const

// ── Opciones del menú ──────────────────────────────────────────
export const NAV_LABEL = {
  dashboard:    'Dashboard',
  calendar:     'Calendario',
  patients:     T.persona.Plural,
  therapists:   T.tituloProfesionales,
  rooms:        T.sala.Plural,
  roomsEvents:  `${T.sala.Plural} y Eventos`,
  payments:     'Pagos',
  reminders:    'Recordatorios',
  approvals:    'Aprobaciones',
  users:        'Cuentas del sistema',
  reports:      'Reportes',
  bot:          'Simulador Bot',
  configSystem: 'Parámetros del sistema',
  appearance: 'Apariencia',
  myAgenda:     'Mi Agenda',
  myPatients:   `Mis ${T.persona.Plural}`,
  confirmToday: 'Confirmar Hoy',
  events:       'Eventos',
  myPayments:   'Mis Pagos',
  myRequests:   'Mis Solicitudes',
  documents:    'Documentos',
  myStats:      'Mi Estadística',
  help:         'Ayuda',
}

// ── Etiquetas de campos de formulario ──────────────────────────
export const FORM_LABEL = {
  search:           'Buscar',
  legalName:        'Nombre legal',
  preferredName:    'Nombre preferido',
  phone:            'Teléfono',
  email:            'Email',
  age:              'Edad',
  sessionFee:       `Cuota de ${T.sesion.singular} (MXN)`,
  emergencyName:    'Contacto emergencia (nombre)',
  emergencyPhone:   'Contacto emergencia (tel)',
  therapistAssigned: `${T.profesional.Singular} a cargo`,
  consultationReason: T.motivo,
  coordinatorNotes: 'Notas de coordinación',
  specialties:      'Especialidades (separadas por coma)',
  cedula:           T.credencial,
  workDays:         'Días de atención',
  therapistFilter:  T.profesional.Singular,
  statusFilter:     'Estado',
  feeFilter:        'Cuota',
  onboardingFilter: 'Onboarding',
  reviewerNotes:    'Notas de revisión',
  requesterNotes:   'Notas',
  balancePolicy:    'Política de saldo',
}

// ── Opciones de selects y filtros ──────────────────────────────
export const SELECT = {
  allInclusive:       T.todas,
  all:                'Todos',
  allFem:             'Todas',
  selectTherapist:    `Selecciona ${T.profesional.singular}…`,
  selectRoom:         `Selecciona ${T.sala.singular}…`,
  selectDate:         'Selecciona fecha…',
  noRoom:             `Sin ${T.sala.singular}`,
  noRoomSpecific:     `Cualquier ${T.sala.singular}`,
  statusActive:       NICHO.estados.active,
  statusPaused:       NICHO.estados.paused,
  statusDischarged:   NICHO.estados.discharged,
  statusArchived:     NICHO.estados.archived,
  feeFree:            'Sin cuota',
  feePaid:            'Con cuota',
  onboardingComplete: 'Completo',
  onboardingIncomplete: 'Incompleto',
  freeRoom:           `${T.sala.Singular} sin costo`,
}

// ── Botones y acciones ─────────────────────────────────────────
export const ACTION = {
  cancel:            'Cancelar',
  save:              'Guardar',
  saving:            'Guardando…',
  creating:          'Creando…',
  newPatient:        `Agregar ${T.persona.singular}`,
  newTherapist:      `Agregar ${T.profesional.singular}`,
  createPatient:     `Registrar ${T.persona.singular}`,
  createTherapist:   `Registrar ${T.profesional.singular}`,
  edit:              'Editar',
  delete:            'Eliminar',
  approve:           'Aprobar',
  reject:            'Rechazar',
  confirm:           'Confirmar',
  reserveRoom:       `Reservar ${T.sala.singular}`,
  requestReserve:    'Solicitar reserva',
  requestReserveRoom: `Solicitar reserva de ${T.sala.singular}`,
  send:              'Enviar',
  registerPayment:   'Registrar pago',
  sendPaymentRequest: 'Enviar solicitud de pago',
}

// ── Mensajes de éxito ──────────────────────────────────────────
export const SUCCESS = {
  patientCreated:        `Registro de ${T.persona.singular} creado.`,
  therapistCreated:      `Registro de ${T.profesional.singular} creado.`,
  therapistUpdated:      'Datos actualizados.',
  therapistActivated:    'Cuenta activada.',
  therapistDeactivated:  'Cuenta inactivada.',
  sessionCancelled:      `${T.sesion.Singular} cancelada.`,
  roomReserved:          'Reserva registrada.',
  newTransfer:           'Nueva transferencia pendiente de verificación',
  newIntake:             'Nueva solicitud de ingreso recibida',
  paymentRequestSent:    'Solicitud de pago enviada a coordinación.',
  policyUpdated:         'Política de saldo actualizada.',
}

// ── Mensajes de error y validación ─────────────────────────────
export const ERROR = {
  network:          'Error de red.',
  generic:          'No se pudo procesar la solicitud.',
  updateFail:       'No se pudo actualizar.',
  patientRequired:  `Nombre, teléfono y ${T.profesional.singular} son obligatorios.`,
  emergencyRequired: 'El contacto de emergencia es obligatorio.',
  patientCreateFail: `No se pudo crear el registro de ${T.persona.singular}.`,
  therapistCreateFail: `No se pudo crear el registro de ${T.profesional.singular}.`,
  therapistLegalNameRequired: 'El nombre legal es requerido.',
  selectPatient:    `Selecciona ${T.persona.singular}.`,
  selectRoomDate:   `Selecciona ${T.sala.singular} y fecha primero.`,
  noSlots:          `No hay horarios disponibles ese día con esa elección de ${T.sala.singular}.`,
  sessionRequired:  `${T.persona.Singular}, ${T.profesional.singular}, fecha y hora son obligatorios.`,
  invalidData:      'Datos inválidos.',
  // Nuevo: cuenta de profesional sin registro vinculado
  profileNotLinked: `Tu cuenta aún no está vinculada a un registro de ${T.profesional.singular}. Contacta a coordinación.`,
}

// ── Glosario (tooltips y Centro de ayuda) ──────────────────────
// Los términos deben coincidir con las etiquetas *_LABEL de arriba.
type GlossaryEntry = { term: string; definition: string }
export const GLOSSARY: Record<string, GlossaryEntry[]> = {
  patientStatus: [
    { term: PATIENT_STATUS_LABEL.active,     definition: `${T.persona.Singular} con ${T.sesion.plural} en curso actualmente.` },
    { term: PATIENT_STATUS_LABEL.paused,     definition: `${mayuscula(T.proceso)} en pausa temporal (vacaciones, imprevistos).` },
    { term: PATIENT_STATUS_LABEL.discharged, definition: `${T.persona.Singular} que completó o cerró su ${T.proceso}.` },
    { term: PATIENT_STATUS_LABEL.archived,   definition: `${T.expediente.Singular} sin actividad reciente; queda en el archivo.` },
  ],
  sessionStatus: [
    { term: SESSION_STATUS_LABEL.scheduled,  definition: `Cita creada, aún sin confirmación de ${T.profesional.singular}.` },
    { term: SESSION_STATUS_LABEL.confirmed,  definition: `${T.profesional.Singular} confirmó asistencia para esa fecha.` },
    { term: SESSION_STATUS_LABEL.attended,   definition: `La ${T.sesion.singular} se realizó con éxito.` },
    { term: SESSION_STATUS_LABEL.no_show,    definition: `${T.persona.Singular} no se presentó (no-show).` },
    { term: SESSION_STATUS_LABEL.cancelled,  definition: 'La cita fue cancelada antes de realizarse.' },
    { term: SESSION_STATUS_LABEL.rescheduled, definition: 'Se cambió la fecha/hora de esta cita.' },
  ],
  approvalStatus: [
    { term: APPROVAL_STATUS_LABEL.pending,   definition: 'Esperando revisión y respuesta de coordinación.' },
    { term: APPROVAL_STATUS_LABEL.approved,  definition: 'Coordinación autorizó el cambio solicitado.' },
    { term: APPROVAL_STATUS_LABEL.rejected,  definition: 'Coordinación no pudo aprobar la solicitud en este momento.' },
    { term: APPROVAL_STATUS_LABEL.cancelled, definition: `Solicitud retirada o descartada automáticamente por conflicto de ${T.sala.singular}.` },
  ],
  approvalType: [
    { term: APPROVAL_TYPE_LABEL.reschedule_once,         definition: `Cambiar fecha/hora de una ${T.sesion.singular} específica.` },
    { term: APPROVAL_TYPE_LABEL.reschedule_permanent,    definition: `Cambiar el día/horario recurrente de ${T.persona.singular}.` },
    { term: APPROVAL_TYPE_LABEL.patient_discharge,       definition: `Solicitar el cierre formal de un ${T.proceso}.` },
    { term: APPROVAL_TYPE_LABEL.fee_change,              definition: `Modificar la cuota de ${T.sesion.singular} de ${T.persona.singular}.` },
    { term: APPROVAL_TYPE_LABEL.cancellation,            definition: `Cancelar una ${T.sesion.singular} o un ${T.proceso}.` },
    { term: APPROVAL_TYPE_LABEL.room_reservation,        definition: `Apartar ${T.sala.singular} fuera del horario habitual de ${T.sesion.plural}.` },
    { term: APPROVAL_TYPE_LABEL.patient_edit,            definition: `Propuesta de ${T.profesional.singular} para modificar datos de ${T.persona.singular}. Requiere aprobación.` },
    { term: APPROVAL_TYPE_LABEL.private_session_request, definition: `Solicitud para registrar una ${T.sesion.singular} privada de ${T.profesional.singular}, fuera de la ${T.organizacion.singular}.` },
    { term: APPROVAL_TYPE_LABEL.session_request,         definition: `Solicitud de ${T.profesional.singular} para crear una ${T.sesion.singular} individual (pasa por aprobación de coordinación).` },
    { term: APPROVAL_TYPE_LABEL.recurrence_request,      definition: `Solicitud de ${T.profesional.singular} para crear una serie semanal (se materializa al aprobar).` },
    { term: APPROVAL_TYPE_LABEL.payment_request,         definition: `Solicitud de ${T.profesional.singular} para registrar un pago recibido (crea el registro al aprobar).` },
  ],
  rooms: [
    { term: T.sesion.Singular, definition: `${T.sala.Singular} en uso por una cita ya asignada.` },
    { term: 'Reserva', definition: `${T.sala.Singular} en reserva para otro uso (reunión, supervisión, etc.).` },
    { term: 'Ocupado', definition: 'Sin disponibilidad en ese horario.' },
  ],
  paymentStatus: [
    { term: 'Verificado', definition: 'Coordinación confirmó la recepción del pago.' },
    { term: 'Pendiente',  definition: 'El comprobante aún no ha sido revisado por coordinación.' },
    { term: 'En disputa', definition: 'Hay una inconsistencia en el pago que requiere revisión.' },
  ],
  operations: [
    { term: 'Corte semanal',     definition: `Resumen de lunes a sábado de ${T.sesion.plural}, pagos y distribución por ${T.profesional.singular}.` },
    { term: 'Adeudo de efectivo', definition: `Monto en efectivo que cada ${T.profesional.singular} recibió y debe depositar a la ${T.organizacion.singular} (su parte en pagos en efectivo, según el porcentaje y el umbral de cuota definidos en Configuración).` },
    { term: 'Arrastrar saldo',   definition: 'El adeudo pendiente se descuenta automáticamente de los cortes siguientes hasta saldarse.' },
    { term: 'Liquidar',          definition: `Cada ${T.profesional.singular} deposita el adeudo dentro de esa misma semana. Si no deposita, el saldo se arrastra y queda marcado como vencido.` },
    { term: 'Serie semanal',     definition: `Hasta 52 ${T.sesion.plural} creadas automáticamente cada 7 días a partir de una primera fecha. Las fechas con conflicto se omiten.` },
    { term: `${T.sesion.Singular} individual`, definition: `${T.sesion.Singular} única creada directamente por coordinación o solicitada por ${T.profesional.singular} vía aprobación.` },
    { term: 'Quincenal (una a una)', definition: `Las ${T.sesion.plural} quincenales se registran manualmente una por una, sujetas a disponibilidad de quienes tienen horario fijo.` },
    { term: 'Aprobación',        definition: 'Solicitud de cambio que coordinación debe revisar antes de aplicarse. Expira si no se atiende en el plazo configurado.' },
    { term: T.sala.Singular,     definition: `Cualquier lugar físico o virtual donde se dan ${T.sesion.plural}. Solo coordinación lo asigna.` },
    { term: 'Saldo acumulado',   definition: `Suma histórica de adeudos de efectivo no liquidados de cada ${T.profesional.singular}.` },
    { term: 'ID corto',          definition: `Identificador legible de cada ${T.persona.singular} (U-001…) y de cada ${T.profesional.singular} (T-001…). Estable y nunca se reasigna.` },
  ],
}
