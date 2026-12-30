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
  if (!profile || !profile.is_active || (profile.role !== 'superadmin' && profile.role !== 'readonly')) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  donor_name: z.string().min(1).max(200),
  amount: z.number().positive().max(500000),
  payment_method: z.enum(['transfer', 'cash']),
  reason: z.string().max(1000).optional(),
  notes: z.string().max(1000).optional(),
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
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('donations')
    .insert({
      donor_name: parsed.data.donor_name,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      reason: parsed.data.reason || null,
      notes: parsed.data.notes || null,
      recorded_by: profile.user_id,
    })
    .select()
    .single()

  if (error || !data) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'donations', recordId: data.id, action: 'create',
    userId: profile.user_id, role: profile.role,
    after: { donor_name: parsed.data.donor_name, amount: parsed.data.amount },
    ip, userAgent,
  })

  return NextResponse.json(data, { status: 201 })
}
