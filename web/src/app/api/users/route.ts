import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca, marcaTexto, esIdiomaGuardable } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('user_id, full_name, username, email, phone, role, is_active, idioma, last_seen_at, created_at')
    .order('full_name')
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  full_name: z.string().min(2).max(160),
  username: z.string().min(2).max(60).regex(/^[a-z0-9_.-]+$/, marcaTexto('Solo letras minúsculas, números, guiones y puntos.')),
  email: z.string().email().max(160),
  phone: z.string().min(1).max(30),
  password: z.string().min(8).max(100),
  role: z.enum(['superadmin', 'admin', 'readonly', 'calendar']),
  is_active: z.boolean().default(true),
  // Idioma de la cuenta: así la persona entra desde el primer día en su
  // idioma. null = sin elegir (usa el idioma general). Solo los que se pueden
  // guardar (mismos que el CHECK de la migración 052).
  idioma: z.string().refine(esIdiomaGuardable, marcaTexto('Idioma no válido.')).nullable().default(null),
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
    const msg = t(parsed.error.issues[0]?.message || 'Datos inválidos.')
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const supabase = await createServerClient()

  // Check username uniqueness
  const { data: existing } = await supabase
    .from('profiles').select('user_id').eq('username', parsed.data.username.toLowerCase()).single()
  if (existing) return NextResponse.json({ error: t('El nombre de usuario ya está en uso.') }, { status: 409 })

  // Superadmin validado arriba → las escrituras de cuentas y perfiles usan el
  // service role (el rol authenticated ya no puede escribir columnas
  // administrativas de profiles, ver migración 045).
  const admin = createAdminClient()

  // Create auth user (email confirmed, no email sent)
  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.full_name },
  })

  if (authErr || !created?.user) {
    // No se devuelve el mensaje crudo de GoTrue al cliente
    console.error('[users/create] auth:', authErr?.message)
    const duplicated = authErr?.message?.toLowerCase().includes('already')
    return NextResponse.json(
      { error: duplicated ? t('Ya existe una cuenta con ese correo.') : t(GENERIC) },
      { status: duplicated ? 409 : 500 },
    )
  }

  const { error: profileErr } = await admin.from('profiles').upsert({
    user_id: created.user.id,
    full_name: parsed.data.full_name,
    username: parsed.data.username.toLowerCase(),
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone,
    role: parsed.data.role,
    is_active: parsed.data.is_active,
    must_change_password: true,
    idioma: parsed.data.idioma,
  })

  if (profileErr) {
    console.error('[users/create] profile:', profileErr.message)
    await admin.auth.admin.deleteUser(created.user.id)
    return NextResponse.json({ error: t('No se pudo crear el perfil.') }, { status: 500 })
  }

  // When role is admin (therapist), create a therapists row and link it back to the profile
  if (parsed.data.role === 'admin') {
    const { data: therapistRow, error: therapistErr } = await supabase
      .from('therapists')
      .insert({
        full_name: parsed.data.full_name,
        email: parsed.data.email.toLowerCase(),
        user_id: created.user.id,
        status: 'active',
        is_public: false,
      })
      .select('id')
      .single()

    if (!therapistErr && therapistRow) {
      await admin
        .from('profiles')
        .update({ therapist_id: therapistRow.id })
        .eq('user_id', created.user.id)
    }
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'profiles', recordId: created.user.id, action: 'create',
    userId: profile.user_id, role: profile.role,
    after: { username: parsed.data.username, email: parsed.data.email, role: parsed.data.role, idioma: parsed.data.idioma },
    ip, userAgent,
  })

  return NextResponse.json({ ok: true, user_id: created.user.id }, { status: 201 })
}
