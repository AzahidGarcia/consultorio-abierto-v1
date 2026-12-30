import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

// Quita la verificación en dos pasos de una cuenta (por ejemplo, perdió el
// celular). Solo superadmin. La persona puede volver a activarla en /seguridad.
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  // Superadmin validado arriba → service role para la API de administración de Auth
  const supabase = createAdminClient()
  const { data, error } = await supabase.auth.admin.mfa.listFactors({ userId: id })
  if (error) {
    console.error('[users/mfa] list:', error.message)
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }
  for (const factor of data.factors) {
    const { error: delErr } = await supabase.auth.admin.mfa.deleteFactor({ id: factor.id, userId: id })
    if (delErr) {
      console.error('[users/mfa] delete:', delErr.message)
      return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    }
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'auth.mfa_factors', recordId: id, action: 'delete',
    userId: profile.user_id, role: profile.role,
    after: { factores_quitados: data.factors.length }, ip, userAgent,
  })

  return NextResponse.json({ ok: true, quitados: data.factors.length })
}
