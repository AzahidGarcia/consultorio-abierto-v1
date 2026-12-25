import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient, createAnonServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { patientPhone, patientAgeRange, patientEmergencyPhone } from '@/lib/validation/patient-fields'
import { opciones, RANGO_MENOR } from '@/config/opciones'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const intakeSchema = z.object({
  full_name: z.string().min(2).max(160),
  preferred_name: z.string().min(1).max(80),
  age_range: patientAgeRange,
  phone: patientPhone,
  email: z.string().email().max(160).nullable().optional(),
  emergency_contact_name: z.string().min(2).max(160),
  emergency_contact_phone: patientEmergencyPhone,
  reason_for_consultation: z.string().max(1000).nullable().optional(),
  preferred_therapist_id: z.string().uuid().nullable().optional(),
  preferred_days: z.array(z.string()).max(7).optional(),
  additional_info: z.string().max(1000).nullable().optional(),
  // Consentimiento expreso del aviso de privacidad (LFPDPPP art. 9):
  // sin él no se guarda la solicitud.
  privacy_consent: z.literal(true),
  // Solo para menores de edad (si la instalación los acepta en línea)
  guardian_name: z.string().min(2).max(160).nullable().optional(),
  guardian_phone: patientEmergencyPhone.nullable().optional(),
  guardian_consent: z.boolean().optional(),
})

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('intake_submissions')
    .select('*, preferred_therapist:therapists(id, preferred_name, full_name)')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: NextRequest) {
  const { t } = await getT()
  // Rate-limit: 5 submissions per hour per IP
  const ip = getClientIp(request)
  const rl = rateLimit({ key: `intake:${ip}`, max: 5, windowMs: 60 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: t('Demasiados envíos. Intenta más tarde.') }, { status: 429 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = intakeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: t('Datos inválidos.'), details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    )
  }

  // Menores de edad: por defecto no se reciben en línea (ver config/opciones.ts).
  // Si se aceptan, se exige quién es la madre, padre o tutor y su consentimiento.
  const esMenor = parsed.data.age_range === RANGO_MENOR
  if (esMenor && !opciones.aceptaMenores) {
    return NextResponse.json(
      { error: t('Por ahora no recibimos solicitudes de menores de edad en línea. Escríbenos para atenderte junto con tu madre, padre o tutor.') },
      { status: 400 },
    )
  }
  if (esMenor && (!parsed.data.guardian_name || !parsed.data.guardian_phone || parsed.data.guardian_consent !== true)) {
    return NextResponse.json(
      { error: t('Datos inválidos.'), details: { guardian_name: [t('Falta la madre, padre o tutor y su consentimiento.')] } },
      { status: 400 },
    )
  }

  // privacy_consent y guardian_consent no son columnas: se guardan como fechas.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { privacy_consent: _consent, guardian_consent: _guardian, guardian_name, guardian_phone, ...fields } = parsed.data
  const ahora = new Date().toISOString()
  const datosTutor = esMenor
    ? { guardian_name, guardian_phone, guardian_consent_at: ahora }
    : {}

  // Detect if this is a logged-in therapist submitting
  let submittedBy: string | null = null
  try {
    const profile = await getProfile()
    if (profile?.is_active) submittedBy = profile.user_id
  } catch { /* anon is fine */ }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('intake_submissions')
    .insert({ ...fields, ...datosTutor, privacy_consent_at: ahora, submitted_by: submittedBy })
    .select('id')
    .single()

  if (error || !data) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  // Solo se regresa el id: no hace falta mandar de vuelta los datos personales.
  return NextResponse.json({ id: data.id }, { status: 201 })
}
