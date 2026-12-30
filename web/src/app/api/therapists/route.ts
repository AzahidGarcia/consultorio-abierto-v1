import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin' && profile.role !== 'admin' && profile.role !== 'readonly') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('therapists')
    .select('id, full_name, preferred_name, status')
    .eq('status', 'active')
    .order('full_name')
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  full_name: z.string().min(2).max(160),
  preferred_name: z.string().min(1).max(80).nullable().optional(),
  cedula: z.string().max(40).nullable().optional(),
  email: z.string().email().max(160).nullable().optional(),
  whatsapp: z.string().max(20).nullable().optional(),
  specialties: z.array(z.string()).optional(),
  bio_short: z.string().max(200).nullable().optional(),
  schedule_days: z.array(z.string()).optional(),
  is_public: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('therapists')
    .insert({
      full_name: parsed.data.full_name,
      preferred_name: parsed.data.preferred_name || null,
      cedula: parsed.data.cedula || null,
      email: parsed.data.email || null,
      whatsapp: parsed.data.whatsapp || null,
      specialties: parsed.data.specialties || [],
      bio_short: parsed.data.bio_short || null,
      schedule_days: parsed.data.schedule_days || [],
      is_public: parsed.data.is_public ?? false,
      status: 'active',
    })
    .select()
    .single()

  if (error || !data) {
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'therapists',
    recordId: data.id,
    action: 'create',
    userId: profile.user_id,
    role: profile.role,
    after: data,
    ip,
    userAgent,
  })

  return NextResponse.json(data, { status: 201 })
}
