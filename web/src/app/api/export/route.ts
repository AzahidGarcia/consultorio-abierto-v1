import { ENTITY } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { toCsv, csvResponse } from '@/lib/csv'
import { logAction, extractRequestMeta } from '@/lib/audit'

type JoinedRecord = { preferred_name?: string | null; full_name?: string | null; name?: string | null }

function pick(obj: unknown, ...keys: string[]): string {
  if (!obj || typeof obj !== 'object') return ''
  const r = obj as Record<string, string | null | undefined>
  for (const k of keys) { if (r[k]) return r[k]! }
  return ''
}

void (undefined as unknown as JoinedRecord)

export async function GET(request: NextRequest) {
  const profile = await getProfile()
  // is_active: una cuenta desactivada no puede descargar datos aunque
  // conserve una sesión abierta.
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 403 })
  }

  const entity = request.nextUrl.searchParams.get('entity')
  const ENTITIES = ['patients', 'therapists', 'payments', 'sessions', 'calendar']
  if (!entity || !ENTITIES.includes(entity)) {
    return NextResponse.json({ error: 'Entidad no válida. Usa: patients, therapists, payments, sessions, calendar' }, { status: 400 })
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
      is_free_tier: p.is_free_tier ? 'Sí' : 'No',
      is_internal_referral: p.is_internal_referral ? 'Sí' : 'No',
      onboarding_completed: p.onboarding_completed ? 'Sí' : 'No',
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'full_name', label: 'Nombre legal' },
      { key: 'preferred_name', label: 'Nombre preferido' },
      { key: 'status', label: 'Estado' },
      { key: 'therapist', label: ENTITY.Therapist },
      { key: 'session_fee', label: 'Cuota (MXN)' },
      { key: 'is_free_tier', label: 'Gratuito' },
      { key: 'session_frequency', label: 'Frecuencia' },
      { key: 'phone', label: 'Teléfono' },
      { key: 'email', label: 'Email' },
      { key: 'age_range', label: 'Edad' },
      { key: 'intake_source', label: 'Fuente de captación' },
      { key: 'is_internal_referral', label: 'Referido interno' },
      { key: 'referred_by', label: 'Referido por' },
      { key: 'onboarding_completed', label: 'Onboarding completo' },
      { key: 'created_at', label: 'Fecha de alta' },
      // Columnas sensibles (motivo, notas, contacto de emergencia): solo si la
      // instalación lo permite. Por defecto NO salen en el CSV, porque un
      // archivo descargado ya no está protegido por permisos ni bitácora.
      ...(exportarSensibles ? [
        { key: 'reason_for_consultation', label: 'Motivo de consulta' },
        { key: 'emergency_contact_name', label: 'Contacto emergencia' },
        { key: 'emergency_contact_phone', label: 'Tel. emergencia' },
        { key: 'coordinator_notes', label: 'Notas coordinación' },
      ] : []),
    ]
    return csvResponse(toCsv(rows, columns), `${ENTITY.patients}_${now}.csv`)
  }

  if (entity === 'therapists') {
    const { data } = await supabase
      .from('therapists')
      .select('full_name, preferred_name, email, whatsapp, cedula, status, is_public, specialties, schedule_days, bio_short, created_at')
      .order('full_name')

    const rows = (data || []).map((t) => ({
      ...t,
      specialties: (t.specialties || []).join('; '),
      schedule_days: (t.schedule_days || []).join('; '),
      is_public: t.is_public ? 'Sí' : 'No',
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'full_name', label: 'Nombre legal' },
      { key: 'preferred_name', label: 'Nombre preferido' },
      { key: 'status', label: 'Estado' },
      { key: 'is_public', label: 'Visible público' },
      { key: 'email', label: 'Email' },
      { key: 'whatsapp', label: 'WhatsApp' },
      { key: 'cedula', label: 'Cédula profesional' },
      { key: 'specialties', label: 'Especialidades' },
      { key: 'schedule_days', label: 'Días de atención' },
      { key: 'bio_short', label: 'Presentación' },
      { key: 'created_at', label: 'Fecha de registro' },
    ]
    return csvResponse(toCsv(rows, columns), `${ENTITY.therapists}_${now}.csv`)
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
      payment_method: p.payment_method === 'transfer' ? 'Transferencia' : 'Efectivo',
      receipt_verified: p.receipt_verified ? 'Sí' : 'No',
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'created_at', label: 'Fecha' },
      { key: 'week_label', label: 'Ciclo semanal' },
      { key: 'patient', label: ENTITY.Patient },
      { key: 'therapist', label: ENTITY.Therapist },
      { key: 'amount', label: 'Monto total (MXN)' },
      { key: 'payment_method', label: 'Método' },
      { key: 'therapist_share', label: `Parte de ${ENTITY.therapist} (MXN)` },
      { key: 'association_share', label: 'Parte organización (MXN)' },
      { key: 'receipt_verified', label: 'Recibo verificado' },
      { key: 'verified_at', label: 'Fecha verificación' },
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
      late_cancel_charged: s.late_cancel_charged ? 'Sí' : 'No',
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'scheduled_at', label: 'Fecha y hora' },
      { key: 'patient', label: ENTITY.Patient },
      { key: 'therapist', label: ENTITY.Therapist },
      { key: 'room', label: ENTITY.Room },
      { key: 'duration_minutes', label: 'Duración (min)' },
      { key: 'status', label: 'Estado' },
      { key: 'late_cancel_charged', label: 'Cobro tardío' },
      { key: 'session_notes', label: ENTITY.Note },
      { key: 'session_notes_updated_at', label: 'Nota actualizada el' },
    ]
    return csvResponse(toCsv(rows, columns), `${ENTITY.sessions}_${now}.csv`)
  }

  if (entity === 'calendar') {
    const { data } = await supabase
      .from('calendar_events')
      .select('title, description, starts_at, ends_at, is_public, created_at')
      .order('starts_at', { ascending: false })

    const rows = (data || []).map((e) => ({
      ...e,
      is_public: e.is_public ? 'Público' : 'Interno',
    })) as Record<string, unknown>[]

    const columns = [
      { key: 'title', label: 'Título' },
      { key: 'description', label: 'Descripción' },
      { key: 'starts_at', label: 'Inicio' },
      { key: 'ends_at', label: 'Fin' },
      { key: 'is_public', label: 'Visibilidad' },
      { key: 'created_at', label: 'Creado el' },
    ]
    return csvResponse(toCsv(rows, columns), `calendario_${now}.csv`)
  }

  return NextResponse.json({ error: 'Entidad no válida. Usa: patients, therapists, payments, sessions, calendar' }, { status: 400 })
}

