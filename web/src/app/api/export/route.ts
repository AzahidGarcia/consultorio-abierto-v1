import { T } from '@/config/nichos'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { puedeExportar } from '@/lib/permisos-exportar'
import { toCsv, csvResponse } from '@/lib/csv'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { traducirSiEsDeFabrica } from '@/lib/idiomas/nucleo'
import { DIAS_SEMANA } from '@/lib/labels'

type JoinedRecord = { preferred_name?: string | null; full_name?: string | null; name?: string | null }

function pick(obj: unknown, ...keys: string[]): string {
  if (!obj || typeof obj !== 'object') return ''
  const r = obj as Record<string, string | null | undefined>
  for (const k of keys) { if (r[k]) return r[k]! }
  return ''
}

void (undefined as unknown as JoinedRecord)

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  // Misma regla que decide si las pantallas muestran el botón (solo
  // coordinación con la cuenta activa). Ver lib/permisos-exportar.ts.
  if (!profile || !puedeExportar(profile)) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const entity = request.nextUrl.searchParams.get('entity')
  const ENTITIES = ['patients', 'therapists', 'payments', 'sessions', 'calendar']
  if (!entity || !ENTITIES.includes(entity)) {
    return NextResponse.json({ error: t('Entidad no válida. Usa: patients, therapists, payments, sessions, calendar') }, { status: 400 })
  }

  // Cada exportación queda en la bitácora: es una salida masiva de datos
  // personales (y en pacientes, de datos de salud).
  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: entity,
    recordId: profile.user_id,
    action: 'export',
    userId: profile.user_id,
    role: profile.role,
    after: { entity, format: 'csv', sensibles: entity === 'patients' && process.env.EXPORTAR_DATOS_SENSIBLES === 'true' },
    ip,
    userAgent,
  })
  const supabase = await createServerClient()
  const now = new Date().toISOString().slice(0, 10)

  if (entity === 'patients') {
    // EXPORTAR_DATOS_SENSIBLES=true (variable del servidor) agrega motivo,
    // notas y contacto de emergencia. Ver docs/DECISIONES.md.
    const exportarSensibles = process.env.EXPORTAR_DATOS_SENSIBLES === 'true'
    const { data } = await supabase
      .from('patients')
      // Se leen todas las columnas, pero el CSV solo incluye las sensibles si
      // exportarSensibles es true (ver `columns` abajo).
      .select('full_name, preferred_name, phone, email, age_range, status, session_fee, is_free_tier, session_frequency, intake_source, is_internal_referral, referred_by, onboarding_completed, emergency_contact_name, emergency_contact_phone, reason_for_consultation, coordinator_notes, created_at, therapist:therapists(preferred_name, full_name)')
      .order('status').order('full_name')

    const rows = (data || []).map((p) => ({
      ...p,
      therapist: pick(p.therapist, 'preferred_name', 'full_name'),
      is_free_tier: p.is_free_tier ? t('Sí') : t('No'),
      is_internal_referral: p.is_internal_referral ? t('Sí') : t('No'),
      onboarding_completed: p.onboarding_completed ? t('Sí') : t('No'),
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'full_name', label: t('Nombre legal') },
      { key: 'preferred_name', label: t('Nombre preferido') },
      { key: 'status', label: t('Estado') },
      { key: 'therapist', label: t('{Profesional}') },
      { key: 'session_fee', label: t('Cuota (MXN)') },
      { key: 'is_free_tier', label: t('Gratuito') },
      { key: 'session_frequency', label: t('Frecuencia') },
      { key: 'phone', label: t('Teléfono') },
      { key: 'email', label: t('Email') },
      { key: 'age_range', label: t('Edad') },
      { key: 'intake_source', label: t('Fuente de captación') },
      { key: 'is_internal_referral', label: t('Referido interno') },
      { key: 'referred_by', label: t('Referido por') },
      { key: 'onboarding_completed', label: t('Onboarding completo') },
      { key: 'created_at', label: t('Fecha de alta', undefined, 'registro') },
      // Columnas sensibles (motivo, notas, contacto de emergencia): solo si la
      // instalación lo permite. Por defecto NO salen en el CSV, porque un
      // archivo descargado ya no está protegido por permisos ni bitácora.
      ...(exportarSensibles ? [
        { key: 'reason_for_consultation', label: t('Motivo de consulta') },
        { key: 'emergency_contact_name', label: t('Contacto emergencia') },
        { key: 'emergency_contact_phone', label: t('Tel. emergencia') },
        { key: 'coordinator_notes', label: t('Notas coordinación') },
      ] : []),
    ]
    return csvResponse(toCsv(rows, columns), `${T.persona.plural}_${now}.csv`)
  }

  if (entity === 'therapists') {
    const { data } = await supabase
      .from('therapists')
      .select('full_name, preferred_name, email, whatsapp, cedula, status, is_public, specialties, schedule_days, bio_short, created_at')
      .order('full_name')

    const rows = (data || []).map((item) => ({
      ...item,
      specialties: (item.specialties || []).join('; '),
      schedule_days: (item.schedule_days || []).map((d: string) => traducirSiEsDeFabrica(t, d, DIAS_SEMANA)).join('; '),
      is_public: item.is_public ? t('Sí') : t('No'),
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'full_name', label: t('Nombre legal') },
      { key: 'preferred_name', label: t('Nombre preferido') },
      { key: 'status', label: t('Estado') },
      { key: 'is_public', label: t('Visible público') },
      { key: 'email', label: t('Email') },
      { key: 'whatsapp', label: t('WhatsApp') },
      { key: 'cedula', label: t('Cédula profesional') },
      { key: 'specialties', label: t('Especialidades') },
      { key: 'schedule_days', label: t('Días de atención') },
      { key: 'bio_short', label: t('Presentación') },
      { key: 'created_at', label: t('Fecha de registro') },
    ]
    return csvResponse(toCsv(rows, columns), `${T.profesional.plural}_${now}.csv`)
  }

  if (entity === 'payments') {
    const { data } = await supabase
      .from('payments')
      .select('amount, payment_method, therapist_share, association_share, receipt_verified, week_label, created_at, verified_at, therapist:therapists(preferred_name, full_name), patient:patients(preferred_name, full_name)')
      .order('created_at', { ascending: false })

    const rows = (data || []).map((p) => ({
      ...p,
      therapist: pick(p.therapist, 'preferred_name', 'full_name'),
      patient: pick(p.patient, 'preferred_name', 'full_name'),
      payment_method: p.payment_method === 'transfer' ? t('Transferencia') : t('Efectivo'),
      receipt_verified: p.receipt_verified ? t('Sí') : t('No'),
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'created_at', label: t('Fecha') },
      { key: 'week_label', label: t('Ciclo semanal') },
      { key: 'patient', label: t('{Persona}') },
      { key: 'therapist', label: t('{Profesional}') },
      { key: 'amount', label: t('Monto total (MXN)') },
      { key: 'payment_method', label: t('Método') },
      { key: 'therapist_share', label: t('Parte de {profesional} (MXN)') },
      { key: 'association_share', label: t('Parte organización (MXN)') },
      { key: 'receipt_verified', label: t('Recibo verificado') },
      { key: 'verified_at', label: t('Fecha verificación') },
    ]
    return csvResponse(toCsv(rows, columns), `pagos_${now}.csv`)
  }

  if (entity === 'sessions') {
    const { data } = await supabase
      .from('sessions')
      .select('scheduled_at, duration_minutes, status, late_cancel_charged, session_notes, session_notes_updated_at, therapist:therapists(preferred_name, full_name), patient:patients(preferred_name, full_name), room:rooms(name)')
      .order('scheduled_at', { ascending: false })

    const rows = (data || []).map((s) => ({
      ...s,
      therapist: pick(s.therapist, 'preferred_name', 'full_name'),
      patient: pick(s.patient, 'preferred_name', 'full_name'),
      room: pick(s.room, 'name'),
      late_cancel_charged: s.late_cancel_charged ? t('Sí') : t('No'),
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'scheduled_at', label: t('Fecha y hora') },
      { key: 'patient', label: t('{Persona}') },
      { key: 'therapist', label: t('{Profesional}') },
      { key: 'room', label: t('{Sala}') },
      { key: 'duration_minutes', label: t('Duración (min)') },
      { key: 'status', label: t('Estado') },
      { key: 'late_cancel_charged', label: t('Cobro tardío') },
      { key: 'session_notes', label: t('{Nota}') },
      { key: 'session_notes_updated_at', label: t('Nota actualizada el') },
    ]
    return csvResponse(toCsv(rows, columns), `${T.sesion.plural}_${now}.csv`)
  }

  if (entity === 'calendar') {
    const { data } = await supabase
      .from('calendar_events')
      .select('title, description, starts_at, ends_at, is_public, created_at')
      .order('starts_at', { ascending: false })

    const rows = (data || []).map((e) => ({
      ...e,
      is_public: e.is_public ? t('Público') : t('Interno'),
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'title', label: t('Título') },
      { key: 'description', label: t('Descripción') },
      { key: 'starts_at', label: t('Inicio') },
      { key: 'ends_at', label: t('Fin') },
      { key: 'is_public', label: t('Visibilidad') },
      { key: 'created_at', label: t('Creado el') },
    ]
    return csvResponse(toCsv(rows, columns), `calendario_${now}.csv`)
  }

  return NextResponse.json({ error: t('Entidad no válida. Usa: patients, therapists, payments, sessions, calendar') }, { status: 400 })
}

// Lo que la pantalla manda al exportar. Textos cortos: es para la bitácora.
const EXPORTACION_DE_PANTALLA = z.object({
  entity: z.literal('payments'),
  filas: z.number().int().min(0).max(100000),
  periodo: z.string().max(20).nullable().optional(),
  semana: z.string().max(20).nullable().optional(),
  terapeuta: z.string().max(64).nullable().optional(),
})

// POST: deja en la bitácora una exportación que se arma en el navegador.
// Hoy es la de Pagos: exporta lo que la pantalla muestra con sus filtros
// (periodo, semana, terapeuta), por eso no pasa por el GET de arriba.
// La pantalla llama aquí ANTES de descargar; si esto falla, no descarga.
// Solo se guarda qué se exportó y con qué filtros, nunca los datos.
export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !puedeExportar(profile)) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const datos = EXPORTACION_DE_PANTALLA.safeParse(body)
  if (!datos.success) {
    return NextResponse.json({ error: t('No se pudo exportar.') }, { status: 400 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: datos.data.entity,
    recordId: profile.user_id,
    action: 'export',
    userId: profile.user_id,
    role: profile.role,
    after: { ...datos.data, format: 'csv', origen: 'pantalla' },
    ip,
    userAgent,
  })
  return NextResponse.json({ ok: true })
}

