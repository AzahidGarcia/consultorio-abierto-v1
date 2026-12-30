import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { safeDbError } from '@/lib/log'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .order('starts_at', { ascending: true })
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).nullable().optional(),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime().nullable().optional(),
  is_public: z.boolean().default(true),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('calendar_events')
    .insert({ ...parsed.data, created_by: profile.user_id })
    .select()
    .single()
  if (error || !data) {
    console.error('[POST /api/events] insert failed:', JSON.stringify(safeDbError(error)))
    return NextResponse.json({ error: t('No se pudo crear el evento. Verifica las fechas e intenta de nuevo.') }, { status: 500 })
  }
  return NextResponse.json(data, { status: 201 })
}
