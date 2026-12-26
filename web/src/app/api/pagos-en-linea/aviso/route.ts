import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { proveedorActivo, FirmaInvalidaError } from '@/lib/pagos-en-linea'
import { registrarPago } from '@/lib/domain/pagos'
import { logAction } from '@/lib/audit'
import { safeDbError } from '@/lib/log'
import { getTInstalacion } from '@/lib/idiomas/servidor'

// ============================================================
// POST /api/pagos-en-linea/aviso — el proveedor (Stripe o Mercado Pago)
// avisa aquí que un cobro cambió. Esta URL se pega en el panel del
// proveedor (ver docs/manual-tecnico.md, "Pago en línea").
//
// Seguridad:
//   - Stripe: se verifica la firma Stripe-Signature (si no, 400).
//   - Mercado Pago: se verifica x-signature si hay secreto y SIEMPRE se
//     consulta el pago a la API de Mercado Pago con nuestro token.
//   - El monto y la moneda deben coincidir con el cobro guardado.
//   - Idempotente: si el proveedor repite el aviso, el pago no se
//     registra dos veces (se "aparta" el cobro con un UPDATE condicional
//     antes de registrar el pago).
//
// Si algo falla de nuestro lado respondemos 500 para que el proveedor
// reintente más tarde; si el aviso no nos sirve respondemos 200.
// ============================================================

export async function POST(request: Request) {
  const proveedor = proveedorActivo()
  if (!proveedor) return NextResponse.json({ ok: false }, { status: 404 })

  let aviso
  try {
    aviso = await proveedor.leerAviso(request)
  } catch (e) {
    if (e instanceof FirmaInvalidaError) {
      console.warn('[pagos] aviso rechazado:', e.message)
      return NextResponse.json({ ok: false }, { status: 400 })
    }
    console.error('[pagos] no se pudo leer el aviso', e instanceof Error ? e.message : e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
  if (!aviso || !/^[0-9a-f-]{36}$/i.test(aviso.referencia)) {
    return NextResponse.json({ ok: true })   // nada que hacer
  }

  // Sin sesión de usuario: es el proveedor quien llama. La referencia y
  // el monto ya se validaron contra el proveedor arriba.
  const admin = createAdminClient()
  const { data: cobro } = await admin
    .from('cobros_en_linea')
    .select('id, patient_id, therapist_id, session_id, amount, currency, proveedor, estado')
    .eq('id', aviso.referencia)
    .maybeSingle()
  if (!cobro || cobro.proveedor !== proveedor.nombre) return NextResponse.json({ ok: true })

  if (aviso.estado === 'fallido') {
    await admin.from('cobros_en_linea')
      .update({ estado: 'fallido', updated_at: new Date().toISOString() })
      .eq('id', cobro.id).eq('estado', 'pendiente')
    return NextResponse.json({ ok: true })
  }
  if (aviso.estado !== 'pagado') return NextResponse.json({ ok: true })

  // ¿Cobraron lo mismo que pedimos? Si no, no se registra y queda en el log.
  const esperado = Math.round(Number(cobro.amount) * 100)
  const monedaOk = !aviso.moneda || aviso.moneda === cobro.currency
  if (aviso.montoCentavos !== esperado || !monedaOk) {
    console.error(`[pagos] ALERTA: el cobro ${cobro.id} se pagó con otro monto o moneda; no se registró. Revísalo en el panel del proveedor.`)
    return NextResponse.json({ ok: true })
  }

  // Apartar el cobro: solo un aviso puede pasarlo de pendiente/fallido a pagado.
  const { data: apartado } = await admin
    .from('cobros_en_linea')
    .update({ estado: 'pagado', id_pago_externo: `${proveedor.nombre}:${aviso.idExterno}`, updated_at: new Date().toISOString() })
    .eq('id', cobro.id)
    .in('estado', ['pendiente', 'fallido'])
    .select('id')
  if (!apartado || apartado.length === 0) return NextResponse.json({ ok: true })  // ya estaba registrado

  // Datos que usa la regla central de pagos (reparto y semana del corte)
  const { data: patient } = await admin.from('patients').select('session_fee').eq('id', cobro.patient_id).maybeSingle()
  let sessionDate: string | null = null
  if (cobro.session_id) {
    const { data: sesion } = await admin.from('sessions').select('scheduled_at').eq('id', cobro.session_id).maybeSingle()
    sessionDate = sesion?.scheduled_at ?? null
  }

  // Un pago en línea se reparte igual que una transferencia y ya llega
  // verificado (el dinero lo confirmó el proveedor).
  const { data: pago, error } = await registrarPago(admin, {
    patient_id: cobro.patient_id,
    session_id: cobro.session_id,
    therapist_id: cobro.therapist_id,
    amount: Number(cobro.amount),
    payment_method: 'transfer',
    sessionFee: patient?.session_fee ?? null,
    sessionDate,
    verification_notes: (await getTInstalacion()).t('Pago en línea ({proveedor}) {folio}', { proveedor: proveedor.nombre, folio: aviso.idExterno }),
    verified: true,
  })
  if (error || !pago) {
    // Se devuelve el cobro a pendiente para que el reintento del proveedor lo registre
    console.error('[pagos] no se pudo registrar el pago', safeDbError(error))
    await admin.from('cobros_en_linea').update({ estado: 'pendiente', id_pago_externo: null }).eq('id', cobro.id)
    return NextResponse.json({ ok: false }, { status: 500 })
  }

  await admin.from('cobros_en_linea').update({ payment_id: pago.id }).eq('id', cobro.id)
  await logAction({
    tableName: 'payments', recordId: pago.id, action: 'create', userId: null, role: null,
    after: { origen: 'pago_en_linea', proveedor: proveedor.nombre, cobro_id: cobro.id, amount: cobro.amount },
  })
  return NextResponse.json({ ok: true })
}
