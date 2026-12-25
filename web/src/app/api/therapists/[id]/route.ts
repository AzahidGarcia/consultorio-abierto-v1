import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  const [therapistRes, patientsRes] = await Promise.all([
    supabase.from('therapists').select('*').eq('id', id).single(),
    supabase
      .from('patients')
      .select('id, preferred_name, full_name, status, session_fee, is_free_tier, created_at')
      .eq('therapist_id', id)
      .order('created_at', { ascending: false }),
  ])
  if (!therapistRes.data) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }
  return NextResponse.json({
    therapist: therapistRes.data,
    patients: patientsRes.data || [],
  })
}

const patchSchema = z.object({
  full_name: z.string().min(2).max(160).optional(),
  preferred_name: z.string().min(1).max(80).nullable().optional(),
  cedula: z.string().max(40).nullable().optional(),
  specialties: z.array(z.string()).optional(),
  bio_short: z.string().max(200).nullable().optional(),
  schedule_days: z.array(z.string()).optional(),
  whatsapp: z.string().max(20).nullable().optional(),
  email: z.string().email().max(160).nullable().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  is_public: z.boolean().optional(),
  balance_policy: z.enum(['arrastrar', 'liquidar']).optional(),
  color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
})

// Fields a therapist (admin role) may update for themselves only
const SELF_UPDATE_FIELDS: (keyof z.infer<typeof patchSchema>)[] = ['balance_policy']

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  // Admin (terapeuta) may only update their own balance_policy
  const isSelfUpdate = profile.role === 'admin' && profile.therapist_id === id
  if (profile.role !== 'superadmin' && !isSelfUpdate) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  // Restrict self-update to allowed fields only
  if (isSelfUpdate) {
    const forbidden = Object.keys(parsed.data).filter(
      (k) => !SELF_UPDATE_FIELDS.includes(k as keyof z.infer<typeof patchSchema>),
    )
    if (forbidden.length > 0) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }
  const supabase = await createServerClient()
  const { data: before } = await supabase.from('therapists').select('*').eq('id', id).single()
  if (!before) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })

  const { data: after, error } = await supabase
    .from('therapists').update(parsed.data).eq('id', id).select().single()
  if (error || !after) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'therapists', recordId: id, action: 'update',
    userId: profile.user_id, role: profile.role, before, after, ip, userAgent,
  })
  return NextResponse.json(after)
}
