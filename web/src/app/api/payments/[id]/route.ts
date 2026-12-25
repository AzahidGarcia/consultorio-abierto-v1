import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  receipt_verified: z.boolean().optional(),
  verification_notes: z.string().max(1000).nullable().optional(),
  is_disputed: z.boolean().optional(),
  dispute_notes: z.string().max(1000).nullable().optional(),
})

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
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data: before } = await supabase
    .from('payments')
    .select('*')
    .eq('id', id)
    .single()
  if (!before) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }

  const update: Record<string, unknown> = { ...parsed.data }
  if (parsed.data.receipt_verified === true) {
    update.verified_at = new Date().toISOString()
  }

  const { data: after, error } = await supabase
    .from('payments')
    .update(update)
    .eq('id', id)
    .select()
    .single()
  if (error || !after) {
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'payments',
    recordId: id,
    action: 'update',
    userId: profile.user_id,
    role: profile.role,
    before,
    after,
    ip,
    userAgent,
  })

  return NextResponse.json(after)
}
