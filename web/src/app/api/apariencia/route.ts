// Guarda la apariencia del sitio (Panel → Apariencia). Solo superadmin.
// El cuerpo pasa por normalizarApariencia: cualquier valor raro se cambia por
// el del tema por defecto, así que a la base solo llegan colores #RRGGBB y
// opciones conocidas.
import { NextResponse, type NextRequest } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { normalizarApariencia } from '@/config/apariencia'
import { LLAVE_APARIENCIA } from '@/lib/apariencia'
import { getT } from '@/lib/idiomas/servidor'

const HEX = /^#[0-9a-fA-F]{6}$/

export async function PUT(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let body: { colores?: Record<string, unknown> } | null
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  // Un color mal escrito se rechaza (en vez de cambiarlo en silencio por otro)
  const colores = body?.colores ?? {}
  if (Object.values(colores).some(c => typeof c !== 'string' || !HEX.test(c))) {
    return NextResponse.json({ error: t('Revisa los colores: cada uno debe tener la forma #RRGGBB.') }, { status: 422 })
  }
  const apariencia = normalizarApariencia(body)

  const supabase = await createServerClient()
  const { error } = await supabase.from('system_config').upsert({
    key: LLAVE_APARIENCIA,
    value: apariencia,
    // Se guarda en la base: siempre en español
    label: 'Apariencia del sitio',
    description: 'Colores, fuentes y secciones de inicio. Se edita en Panel → Apariencia.',
    updated_at: new Date().toISOString(),
    updated_by: profile.user_id,
  })
  if (error) return NextResponse.json({ error: t('No se pudo guardar.') }, { status: 500 })

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'system_config',
    recordId: LLAVE_APARIENCIA,
    action: 'update',
    userId: profile.user_id,
    role: profile.role,
    after: { key: LLAVE_APARIENCIA, tema: apariencia.tema },
    ip,
    userAgent,
  })

  // Las páginas vuelven a leer la apariencia en la siguiente visita
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true, apariencia })
}
