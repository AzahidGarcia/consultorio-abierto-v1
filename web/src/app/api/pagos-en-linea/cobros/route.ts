import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { safeDbError } from '@/lib/log'
import { proveedorActivo, monedaPagos, urlSitio } from '@/lib/pagos-en-linea'
import { siteConfig } from '@/config/site'
import { getT, getTInstalacion } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

// ============================================================
// Ligas de pago en línea (opcional: PAGOS_EN_LINEA).
//
// GET  ?patient_id=...  → cobros de esa persona (RLS: coordinación ve
//                          todo, cada profesional solo los suyos).
// POST { patient_id, session_id?, amount? } → crea una liga de pago y
//      devuelve su URL para mandarla por WhatsApp o correo.
//
// Quién puede crear: coordinación (superadmin) o la/el profesional a quien
// está asignada la persona. El pago NO se registra aquí: se registra
// cuando el proveedor avisa que se pagó (ver ../aviso/route.ts).
// ============================================================

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const patientId = request.nextUrl.searchParams.get('patient_id')
  if (!patientId || !z.string().uuid().safeParse(patientId).success) {
    return NextResponse.json({ error: t('Falta patient_id.') }, { status: 400 })
  }
  // Cliente con la sesión de quien llama: RLS decide qué cobros ve
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('cobros_en_linea')
    .select('id, amount, currency, proveedor, estado, url, created_at, session_id')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const crearSchema = z.object({
  patient_id: z.string().uuid(),
  session_id: z.string().uuid().nullable().optional(),
  // Si no se manda, se cobra la cuota de sesión de la persona
  amount: z.number().min(1).max(50000).optional(),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const proveedor = proveedorActivo()
  if (!proveedor) {
    return NextResponse.json({ error: t('El pago en línea no está activado en esta instalación.') }, { status: 409 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = crearSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  const { patient_id, session_id, amount } = parsed.data

  // Se lee con la sesión de quien llama: si RLS no le deja ver a la
  // persona, tampoco puede cobrarle.
  const supabase = await createServerClient()
  const { data: patient } = await supabase
    .from('patients')
    .select('id, preferred_name, email, session_fee, therapist_id')
    .eq('id', patient_id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: t('No se encontró el registro.') }, { status: 404 })

  // Profesional: solo a personas que tiene asignadas
  if (profile.role === 'admin' && patient.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  // Si se cobra una sesión, debe ser de esta persona. El pago se registra
  // a nombre de quien dio la sesión.
  let therapistId: string = patient.therapist_id
  if (session_id) {
    const { data: sesion } = await supabase
      .from('sessions')
      .select('id, patient_id, therapist_id')
      .eq('id', session_id)
      .maybeSingle()
    if (!sesion || sesion.patient_id !== patient_id) {
      return NextResponse.json({ error: t('La {sesion} no corresponde.') }, { status: 400 })
    }
    therapistId = sesion.therapist_id
  }

  const monto = amount ?? Number(patient.session_fee)
  if (!Number.isFinite(monto) || monto < 1) {
    return NextResponse.json({ error: t('Esta persona no tiene cuota que cobrar. Escribe el monto.') }, { status: 400 })
  }

  // Ya se validaron permisos arriba: el renglón lo escribe el servidor
  // (los usuarios no tienen permiso de INSERT en cobros_en_linea).
  const admin = createAdminClient()
  const moneda = monedaPagos()
  const { data: cobro, error: errCobro } = await admin
    .from('cobros_en_linea')
    .insert({
      patient_id,
      therapist_id: therapistId,
      session_id: session_id || null,
      amount: monto,
      currency: moneda,
      proveedor: proveedor.nombre,
      created_by: profile.user_id,
    })
    .select('id')
    .single()
  if (errCobro || !cobro) {
    console.error('[pagos] no se pudo guardar el cobro', safeDbError(errCobro))
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  const base = urlSitio()!
  try {
    const { url, idExterno } = await proveedor.crearCobro({
      montoCentavos: Math.round(monto * 100),
      moneda,
      // Lo lee quien paga (sin cuenta): va en el idioma general de la plataforma, no en el de quien crea la liga
      concepto: (await getTInstalacion()).t('{Sesion} · {nombre}', { nombre: siteConfig.name }),
      referencia: cobro.id,
      urlExito: `${base}/pago/gracias`,
      urlCancelar: `${base}/pago/cancelado`,
      correo: patient.email || undefined,
    })
    await admin.from('cobros_en_linea').update({ url, id_externo: idExterno, updated_at: new Date().toISOString() }).eq('id', cobro.id)

    const { ip, userAgent } = extractRequestMeta(request)
    await logAction({
      tableName: 'cobros_en_linea', recordId: cobro.id, action: 'create',
      userId: profile.user_id, role: profile.role,
      after: { patient_id, session_id: session_id || null, amount: monto, proveedor: proveedor.nombre },
      ip, userAgent,
    })
    return NextResponse.json({ id: cobro.id, url }, { status: 201 })
  } catch (e) {
    // El proveedor no respondió bien: el cobro queda cancelado y no se cobra nada
    console.error('[pagos] el proveedor no creó la liga', e instanceof Error ? e.message : e)
    await admin.from('cobros_en_linea').update({ estado: 'cancelado', updated_at: new Date().toISOString() }).eq('id', cobro.id)
    return NextResponse.json({ error: t('El proveedor de pagos no respondió. Intenta de nuevo en unos minutos.') }, { status: 502 })
  }
}
