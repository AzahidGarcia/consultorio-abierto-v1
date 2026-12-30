// Fuente única de las etiquetas del sistema.
//
// Las palabras que cambian según el tipo de práctica (paciente, terapeuta,
// sesión, consultorio...) se escriben como variables: {persona}, {profesional},
// {sesion}, {sala}, {organizacion}, {nota}, {expediente}, {servicio} y
// {proceso} (con plural y Mayúscula: {personas}, {Persona}). Se llenan solas
// con el preset activo de src/config/nichos.ts, ya en el idioma de la pantalla.
//
// Todo va marcado con marca() porque estas listas se leen una sola vez al
// arrancar: se traducen al pintarlas, con t(NAV_LABEL.patients). Si se te
// olvida el t(), TypeScript no deja compilar.
//
// Regla de redacción: las frases evitan artículos junto a persona,
// profesional, sala y expediente ("Selecciona {persona}", no "Selecciona la
// {persona}"), para que funcionen con cualquier palabra del preset.

import { NICHO, T } from '@/config/nichos'
import { marca, marcaTexto, type Texto, type Traductor } from '@/lib/idiomas/nucleo'

// ── Estados de la persona atendida ─────────────────────────────
export const PATIENT_STATUS_LABEL = {
  active:     marca(NICHO.estados.active),
  paused:     marca(NICHO.estados.paused),
  discharged: marca(NICHO.estados.discharged),
  archived:   marca(NICHO.estados.archived),
}

// ── Estados de la sesión (la palabra sesión siempre es femenina) ──
export const SESSION_STATUS_LABEL = {
  scheduled:        marca('Agendada'),
  confirmed:        marca('Confirmada'),
  attended:         marca('Asistió'),
  no_show:          marca('No asistió'),
  cancelled:        marca('Cancelada'),
  cancelled_free:   marca('Cancelada'),
  cancelled_billed: marca('Cancelada · cobro'),
  rescheduled:      marca('Reagendada'),
}

// ── Estados de aprobación ──────────────────────────────────────
export const APPROVAL_STATUS_LABEL = {
  pending:   marca('Pendiente'),
  approved:  marca('Aprobada'),
  rejected:  marca('Rechazada'),
  cancelled: marca('Cancelada'),
}

// ── Tipos de aprobación ────────────────────────────────────────
export const APPROVAL_TYPE_LABEL = {
  reschedule_once:         marca('Reagendar única vez'),
  reschedule_permanent:    marca('Reagendar permanente'),
  patient_discharge:       marca(NICHO.estados.solicitudAlta),
  fee_change:              marca('Cambio de cuota'),
  cancellation:            marca('Cancelación'),
  new_patient:             marca('Registro de {persona}'),
  room_reservation:        marca('Reserva de {sala}'),
  patient_edit:            marca('Edición de {expediente}'),
  private_session_request: marca('{Sesion} privada'),
  session_request:         marca('{Sesion} individual'),
  recurrence_request:      marca('Serie semanal'),
  payment_request:         marca('Registro de pago'),
  therapist_change:        marca('Cambio de {profesional}'),
  calendar_event_request:  marca('Solicitud de evento'),
}

// ── Política de saldo ──────────────────────────────────────────
export const BALANCE_POLICY_LABEL = {
  arrastrar: marca('Arrastrar saldo'),
  liquidar:  marca('Liquidar semanalmente'),
}

// ── Frecuencia de sesiones ─────────────────────────────────────
export const FREQ_LABEL = {
  weekly:      marca('Semanal'),
  biweekly:    marca('Quincenal'),
  twice_weekly: marca('Dos veces/sem.'),
  monthly:     marca('Mensual'),
  custom:      marca('Personalizada'),
}

/** Frecuencia ya traducida; si la base trae un valor desconocido, sale tal cual ("—" si no hay). */
export function etiquetaFrecuencia(t: Traductor['t'], valor: string | null | undefined): string {
  if (!valor) return '—'
  return valor in FREQ_LABEL ? t(FREQ_LABEL[valor as keyof typeof FREQ_LABEL]) : valor
}

// ── Roles ──────────────────────────────────────────────────────
export const ROLE_LABEL = {
  superadmin:    marca('Superadmin'),
  admin:         marca('{Profesional}'),
  readonly:      marca('Solo lectura'),
  calendar:      marca('Solo calendario'),
  admin_display: marca('{Profesional} (admin)'),
}

// ── Encabezados de secciones del menú ──────────────────────────
export const NAV_SECTION = {
  clinical:  marca('Atención'),
  operation: marca('Operación'),
  system:    marca('Sistema'),
  config:    marca('Configuración'),
}

// ── Opciones del menú ──────────────────────────────────────────
export const NAV_LABEL = {
  dashboard:    marca('Dashboard'),
  calendar:     marca('Calendario'),
  patients:     marca('{Personas}'),
  therapists:   marca(T.tituloProfesionales),
  rooms:        marca('{Salas}'),
  roomsEvents:  marca('{Salas} y Eventos'),
  payments:     marca('Pagos'),
  reminders:    marca('Recordatorios'),
  approvals:    marca('Aprobaciones'),
  users:        marca('Cuentas del sistema'),
  reports:      marca('Reportes'),
  bot:          marca('Simulador Bot'),
  configSystem: marca('Parámetros del sistema'),
  appearance: marca('Apariencia'),
  myAgenda:     marca('Mi Agenda'),
  myPatients:   marca('Mis {Personas}'),
  confirmToday: marca('Confirmar Hoy'),
  events:       marca('Eventos'),
  myPayments:   marca('Mis Pagos'),
  myRequests:   marca('Mis Solicitudes'),
  documents:    marca('Documentos'),
  myStats:      marca('Mi Estadística'),
  help:         marca('Ayuda'),
}

// ── Etiquetas de campos de formulario ──────────────────────────
export const FORM_LABEL = {
  search:           marca('Buscar'),
  legalName:        marca('Nombre legal'),
  preferredName:    marca('Nombre preferido'),
  phone:            marca('Teléfono'),
  email:            marca('Email'),
  age:              marca('Edad'),
  sessionFee:       marca('Cuota de {sesion} (MXN)'),
  emergencyName:    marca('Contacto emergencia (nombre)'),
  emergencyPhone:   marca('Contacto emergencia (tel)'),
  therapistAssigned: marca('{Profesional} a cargo'),
  consultationReason: marca(T.motivo),
  coordinatorNotes: marca('Notas de coordinación'),
  specialties:      marca('Especialidades (separadas por coma)'),
  cedula:           marca(T.credencial),
  workDays:         marca('Días de atención'),
  therapistFilter:  marca('{Profesional}'),
  statusFilter:     marca('Estado'),
  feeFilter:        marca('Cuota'),
  onboardingFilter: marca('Onboarding'),
  reviewerNotes:    marca('Notas de revisión'),
  requesterNotes:   marca('Notas'),
  balancePolicy:    marca('Política de saldo'),
}

// ── Opciones de selects y filtros ──────────────────────────────
export const SELECT = {
  allInclusive:       marca(T.todas),
  all:                marca('Todos'),
  allFem:             marca('Todas'),
  selectTherapist:    marca('Selecciona {profesional}…'),
  selectRoom:         marca('Selecciona {sala}…'),
  selectDate:         marca('Selecciona fecha…'),
  noRoom:             marca('Sin {sala}'),
  noRoomSpecific:     marca('Cualquier {sala}'),
  statusActive:       marca(NICHO.estados.active),
  statusPaused:       marca(NICHO.estados.paused),
  statusDischarged:   marca(NICHO.estados.discharged),
  statusArchived:     marca(NICHO.estados.archived),
  feeFree:            marca('Sin cuota'),
  feePaid:            marca('Con cuota'),
  onboardingComplete: marca('Completo'),
  onboardingIncomplete: marca('Incompleto'),
  // Cuota gratuita: un lugar sin costo para la persona (no un consultorio ni una sala)
  freeRoom:           marca('Lugar sin costo'),
}

// ── Botones y acciones ─────────────────────────────────────────
export const ACTION = {
  cancel:            marca('Cancelar'),
  save:              marca('Guardar'),
  saving:            marca('Guardando…'),
  creating:          marca('Creando…'),
  newPatient:        marca('Agregar {persona}'),
  newTherapist:      marca('Agregar {profesional}'),
  createPatient:     marca('Registrar {persona}'),
  createTherapist:   marca('Registrar {profesional}'),
  edit:              marca('Editar'),
  delete:            marca('Eliminar'),
  approve:           marca('Aprobar'),
  reject:            marca('Rechazar'),
  confirm:           marca('Confirmar'),
  reserveRoom:       marca('Reservar {sala}'),
  requestReserve:    marca('Solicitar reserva'),
  requestReserveRoom: marca('Solicitar reserva de {sala}'),
  send:              marca('Enviar'),
  registerPayment:   marca('Registrar pago'),
  sendPaymentRequest: marca('Enviar solicitud de pago'),
}

// ── Mensajes de éxito ──────────────────────────────────────────
export const SUCCESS = {
  patientCreated:        marca('Registro de {persona} creado.'),
  therapistCreated:      marca('Registro de {profesional} creado.'),
  therapistUpdated:      marca('Datos actualizados.'),
  therapistActivated:    marca('Cuenta activada.'),
  therapistDeactivated:  marca('Cuenta inactivada.'),
  sessionCancelled:      marca('{Sesion} cancelada.'),
  roomReserved:          marca('Reserva registrada.'),
  newTransfer:           marca('Nueva transferencia pendiente de verificación'),
  newIntake:             marca('Nueva solicitud de ingreso recibida'),
  paymentRequestSent:    marca('Solicitud de pago enviada a coordinación.'),
  policyUpdated:         marca('Política de saldo actualizada.'),
}

// ── Mensajes de error y validación ─────────────────────────────
export const ERROR = {
  network:          marca('Error de red.'),
  generic:          marca('No se pudo procesar la solicitud.'),
  updateFail:       marca('No se pudo actualizar.'),
  patientRequired:  marca('Nombre, teléfono y {profesional} son obligatorios.'),
  emergencyRequired: marca('El contacto de emergencia es obligatorio.'),
  patientCreateFail: marca('No se pudo crear el registro de {persona}.'),
  therapistCreateFail: marca('No se pudo crear el registro de {profesional}.'),
  therapistLegalNameRequired: marca('El nombre legal es requerido.'),
  selectPatient:    marca('Selecciona {persona}.'),
  selectRoomDate:   marca('Selecciona {sala} y fecha primero.'),
  noSlots:          marca('No hay horarios disponibles ese día con esa elección de {sala}.'),
  sessionRequired:  marca('{Persona}, {profesional}, fecha y hora son obligatorios.'),
  invalidData:      marca('Datos inválidos.'),
  // Nuevo: cuenta de profesional sin registro vinculado
  profileNotLinked: marca('Tu cuenta aún no está vinculada a un registro de {profesional}. Contacta a coordinación.'),
}

// ── Días de la semana que se GUARDAN en la base ────────────────
// Se guardan tal cual, en español; solo la etiqueta se traduce al pintarla:
// traducirSiEsDeFabrica(t, dia, DIAS_SEMANA).
export const DIAS_SEMANA = [
  marcaTexto('Lunes'), marcaTexto('Martes'), marcaTexto('Miércoles'), marcaTexto('Jueves'),
  marcaTexto('Viernes'), marcaTexto('Sábado'), marcaTexto('Domingo'),
]

// ── Parámetros del sistema ─────────────────────────────────────
// Nombre y descripción que trae la base desde las migraciones (025, 032 y 040).
// La base los guarda en español y con las palabras de psicología; aquí cada uno
// apunta a la frase que se pinta, con las palabras del nicho como variables
// ({profesional}, {sesion}...). Si alguien los cambió en su base, se muestran
// como los escribió. Al pintarlos: traducirSiEsDeFabrica(t, texto, TEXTOS_PARAMETROS).
export const TEXTOS_PARAMETROS: Readonly<Record<string, string>> = {
  'Terapeuta en transferencia (%)': marcaTexto('{Profesional} en transferencia (%)'),
  'Porcentaje del monto que recibe el terapeuta en pagos por transferencia. La organización recibe el complemento.':
    marcaTexto('Porcentaje del monto que recibe cada {profesional} en pagos por transferencia. La organización recibe el complemento.'),
  'Terapeuta en efectivo (%)': marcaTexto('{Profesional} en efectivo (%)'),
  'Porcentaje del monto que recibe el terapeuta en pagos en efectivo. La organización recibe el complemento.':
    marcaTexto('Porcentaje del monto que recibe cada {profesional} en pagos en efectivo. La organización recibe el complemento.'),
  'Duración de sesión (minutos)': marcaTexto('Duración de {sesion} (minutos)'),
  'Duración estándar de una sesión clínica. Se usa como valor por defecto al agendar.':
    marcaTexto('Duración estándar de una {sesion}. Se usa como valor por defecto al agendar.'),
  'Mínimo de caracteres en nota clínica': marcaTexto('Mínimo de caracteres en {nota}'),
  'Número mínimo de caracteres que debe tener una nota clínica para considerarse válida y liberar el pago.':
    marcaTexto('Número mínimo de caracteres que debe tener una {nota} para considerarse válida y liberar el pago.'),
  'Vigencia de solicitudes (horas)': marcaTexto('Vigencia de solicitudes (horas)'),
  'Horas de vigencia de una solicitud de aprobación pendiente antes de expirar automáticamente.':
    marcaTexto('Horas de vigencia de una solicitud de aprobación pendiente antes de expirar automáticamente.'),
  'Aviso de cancelación (horas)': marcaTexto('Aviso de cancelación (horas)'),
  'Horas de anticipación requeridas para que una cancelación no genere cargo al paciente.':
    marcaTexto('Horas de anticipación requeridas para que una cancelación no genere cargo a {personas}.'),
  'Umbral de comisión (MXN)': marcaTexto('Umbral de comisión (MXN)'),
  'Tarifa de sesión mínima a partir de la cual aplica el reparto. Por debajo: 100% al terapeuta.':
    marcaTexto('Tarifa de {sesion} mínima a partir de la cual aplica el reparto. Por debajo: 100% a cada {profesional}.'),
  'Hora inicio calendario': marcaTexto('Hora inicio calendario'),
  'Hora de inicio visible en la vista de calendario y espacios (24h, 0-12)':
    marcaTexto('Hora de inicio visible en la vista de calendario y {salas} (24h, 0-12)'),
  'Hora fin calendario': marcaTexto('Hora fin calendario'),
  'Hora de fin visible en la vista de calendario y espacios (24h, 13-27 para incluir madrugada)':
    marcaTexto('Hora de fin visible en la vista de calendario y {salas} (24h, 13-27 para incluir madrugada)'),
}

// ── Días de la semana abreviados (0 = domingo) ─────────────────
export const DIA_CORTO: Record<number, Texto> = {
  0: marca('dom'), 1: marca('lun'), 2: marca('mar'), 3: marca('mié'), 4: marca('jue'), 5: marca('vie'), 6: marca('sáb'),
}

// ── Notas que escribe el sistema al resolver una solicitud ─────
// Se GUARDAN en la base en español (no cambies la clave: las ya guardadas
// dejarían de reconocerse). Clave = texto que se guarda; valor = frase que se
// pinta. La del cambio de profesional se guardó con las palabras de un solo
// nicho: al pintarla se usan las del nicho activo.
// Al pintarlas: traducirSiEsDeFabrica(t, nota, LISTA_NOTAS_AUTOMATICAS).
export const LISTA_NOTAS_AUTOMATICAS: Readonly<Record<string, string>> = {
  'Aprobado.': marcaTexto('Aprobado.'),
  'El espacio ya fue asignado a otra solicitud aprobada al mismo tiempo.':
    marcaTexto('El espacio ya fue asignado a otra solicitud aprobada al mismo tiempo.'),
  'Rechazado automáticamente: el/la usuarix fue reasignadx a otro/a terapeutx (therapist_change aprobado). Si es necesario, el/la terapeutx nuevx puede recrear la solicitud.':
    marcaTexto('Rechazado automáticamente: se aprobó un cambio de {profesional} (therapist_change). Si hace falta, quien atiende ahora puede volver a crear la solicitud.'),
}
// Lo que se escribe en la base: la clave de cada nota, en el mismo orden de arriba.
const [aprobado, salaOcupada, cambioDeProfesional] = Object.keys(LISTA_NOTAS_AUTOMATICAS)
export const NOTAS_AUTOMATICAS = { aprobado, salaOcupada, cambioDeProfesional }

// ── Glosario (tooltips y Centro de ayuda) ──────────────────────
// Los términos deben coincidir con las etiquetas *_LABEL de arriba.
type GlossaryEntry = { term: Texto; definition: Texto }
export const GLOSSARY: Record<string, GlossaryEntry[]> = {
  patientStatus: [
    { term: PATIENT_STATUS_LABEL.active,     definition: marca('{Persona} con {sesiones} en curso actualmente.') },
    { term: PATIENT_STATUS_LABEL.paused,     definition: marca('{Proceso} en pausa temporal (vacaciones, imprevistos).') },
    { term: PATIENT_STATUS_LABEL.discharged, definition: marca('{Persona} que completó o cerró su {proceso}.') },
    { term: PATIENT_STATUS_LABEL.archived,   definition: marca('{Expediente} sin actividad reciente; queda en el archivo.') },
  ],
  sessionStatus: [
    { term: SESSION_STATUS_LABEL.scheduled,  definition: marca('Cita creada, aún sin confirmación de {profesional}.') },
    { term: SESSION_STATUS_LABEL.confirmed,  definition: marca('{Profesional} confirmó asistencia para esa fecha.') },
    { term: SESSION_STATUS_LABEL.attended,   definition: marca('La {sesion} se realizó con éxito.') },
    { term: SESSION_STATUS_LABEL.no_show,    definition: marca('{Persona} no se presentó (no-show).') },
    { term: SESSION_STATUS_LABEL.cancelled,  definition: marca('La cita fue cancelada antes de realizarse.') },
    { term: SESSION_STATUS_LABEL.rescheduled, definition: marca('Se cambió la fecha/hora de esta cita.') },
  ],
  approvalStatus: [
    { term: APPROVAL_STATUS_LABEL.pending,   definition: marca('Esperando revisión y respuesta de coordinación.') },
    { term: APPROVAL_STATUS_LABEL.approved,  definition: marca('Coordinación autorizó el cambio solicitado.') },
    { term: APPROVAL_STATUS_LABEL.rejected,  definition: marca('Coordinación no pudo aprobar la solicitud en este momento.') },
    { term: APPROVAL_STATUS_LABEL.cancelled, definition: marca('Solicitud retirada o descartada automáticamente por conflicto de {sala}.') },
  ],
  approvalType: [
    { term: APPROVAL_TYPE_LABEL.reschedule_once,         definition: marca('Cambiar fecha/hora de una {sesion} específica.') },
    { term: APPROVAL_TYPE_LABEL.reschedule_permanent,    definition: marca('Cambiar el día/horario recurrente de {persona}.') },
    { term: APPROVAL_TYPE_LABEL.patient_discharge,       definition: marca('Solicitar el cierre formal de un {proceso}.') },
    { term: APPROVAL_TYPE_LABEL.fee_change,              definition: marca('Modificar la cuota de {sesion} de {persona}.') },
    { term: APPROVAL_TYPE_LABEL.cancellation,            definition: marca('Cancelar una {sesion} o un {proceso}.') },
    { term: APPROVAL_TYPE_LABEL.room_reservation,        definition: marca('Apartar {sala} fuera del horario habitual de {sesiones}.') },
    { term: APPROVAL_TYPE_LABEL.patient_edit,            definition: marca('Propuesta de {profesional} para modificar datos de {persona}. Requiere aprobación.') },
    { term: APPROVAL_TYPE_LABEL.private_session_request, definition: marca('Solicitud para registrar una {sesion} privada de {profesional}, fuera de la {organizacion}.') },
    { term: APPROVAL_TYPE_LABEL.session_request,         definition: marca('Solicitud de {profesional} para crear una {sesion} individual (pasa por aprobación de coordinación).') },
    { term: APPROVAL_TYPE_LABEL.recurrence_request,      definition: marca('Solicitud de {profesional} para crear una serie semanal (se materializa al aprobar).') },
    { term: APPROVAL_TYPE_LABEL.payment_request,         definition: marca('Solicitud de {profesional} para registrar un pago recibido (crea el registro al aprobar).') },
  ],
  rooms: [
    { term: marca('{Sesion}'), definition: marca('{Sala} en uso por una cita ya asignada.') },
    { term: marca('Reserva'), definition: marca('{Sala} en reserva para otro uso (reunión, supervisión, etc.).') },
    { term: marca('Ocupado'), definition: marca('Sin disponibilidad en ese horario.') },
  ],
  paymentStatus: [
    { term: marca('Verificado'), definition: marca('Coordinación confirmó la recepción del pago.') },
    { term: marca('Pendiente'),  definition: marca('El comprobante aún no ha sido revisado por coordinación.') },
    { term: marca('En disputa'), definition: marca('Hay una inconsistencia en el pago que requiere revisión.') },
  ],
  operations: [
    { term: marca('Corte semanal'),     definition: marca('Resumen de lunes a sábado de {sesiones}, pagos y distribución por {profesional}.') },
    { term: marca('Adeudo de efectivo'), definition: marca('Monto en efectivo que cada {profesional} recibió y debe depositar a la {organizacion} (su parte en pagos en efectivo, según el porcentaje y el umbral de cuota definidos en Configuración).') },
    { term: marca('Arrastrar saldo'),   definition: marca('El adeudo pendiente se descuenta automáticamente de los cortes siguientes hasta saldarse.') },
    { term: marca('Liquidar'),          definition: marca('Cada {profesional} deposita el adeudo dentro de esa misma semana. Si no deposita, el saldo se arrastra y queda marcado como vencido.') },
    { term: marca('Serie semanal'),     definition: marca('Hasta 52 {sesiones} creadas automáticamente cada 7 días a partir de una primera fecha. Las fechas con conflicto se omiten.') },
    { term: marca('{Sesion} individual'), definition: marca('{Sesion} única creada directamente por coordinación o solicitada por {profesional} vía aprobación.') },
    { term: marca('Quincenal (una a una)'), definition: marca('Las {sesiones} quincenales se registran manualmente una por una, sujetas a disponibilidad de quienes tienen horario fijo.') },
    { term: marca('Aprobación'),        definition: marca('Solicitud de cambio que coordinación debe revisar antes de aplicarse. Expira si no se atiende en el plazo configurado.') },
    { term: marca('{Sala}'),     definition: marca('Cualquier lugar físico o virtual donde se dan {sesiones}. Solo coordinación lo asigna.') },
    { term: marca('Saldo acumulado'),   definition: marca('Suma histórica de adeudos de efectivo no liquidados de cada {profesional}.') },
    { term: marca('ID corto'),          definition: marca('Identificador legible de cada {persona} (U-001…) y de cada {profesional} (T-001…). Estable y nunca se reasigna.') },
  ],
}
