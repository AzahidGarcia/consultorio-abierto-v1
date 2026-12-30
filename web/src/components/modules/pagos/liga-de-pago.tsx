'use client'

// ============================================================
// Liga de pago en línea (OPCIONAL).
//
// Aparece dentro de la tarjeta "Pagos recientes" de la ficha de una
// persona atendida SOLO si la instalación activó PAGOS_EN_LINEA.
// Crea una liga de Stripe o Mercado Pago por la cuota (o el monto que
// se escriba) para mandarla por WhatsApp o correo. El pago se registra
// solo cuando el proveedor confirma que se pagó.
// ============================================================

import * as React from 'react'
import { Link2, Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

type Cobro = { id: string; amount: number; estado: string; url: string | null; created_at: string }

const ESTADO: Record<string, Texto> = {
  pendiente: marca('Esperando pago'),
  pagado: marca('Pagado'),
  fallido: marca('No se pudo cobrar'),
  cancelado: marca('Cancelado'),
}

export function LigaDePago({ patientId, cuota }: { patientId: string; cuota: number }) {
  const { t, formatMxn, formatDateTime } = useT()
  const [activo, setActivo] = React.useState(false)
  const [proveedor, setProveedor] = React.useState<string | null>(null)
  const [monto, setMonto] = React.useState(cuota > 0 ? String(cuota) : '')
  const [creando, setCreando] = React.useState(false)
  const [cobros, setCobros] = React.useState<Cobro[]>([])

  const cargarCobros = React.useCallback(async () => {
    const res = await fetch(`/api/pagos-en-linea/cobros?patient_id=${patientId}`)
    if (res.ok) setCobros(await res.json())
  }, [patientId])

  // ¿Está encendido el pago en línea? Si no, el componente no muestra nada.
  React.useEffect(() => {
    let vivo = true
    fetch('/api/pagos-en-linea/estado')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo || !d?.activo) return
        setActivo(true)
        setProveedor(d.proveedor)
        void cargarCobros()
      })
      .catch(() => { /* sin pago en línea */ })
    return () => { vivo = false }
  }, [cargarCobros])

  if (!activo) return null

  async function crear() {
    const valor = Number(monto)
    if (!Number.isFinite(valor) || valor < 1) {
      toast.error(t('Escribe un monto válido.'))
      return
    }
    setCreando(true)
    try {
      const res = await fetch('/api/pagos-en-linea/cobros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId, amount: valor }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo crear la liga.')); return }
      await copiar(json.url)
      await cargarCobros()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setCreando(false)
    }
  }

  async function copiar(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      toast.success(t('Liga copiada. Pégala en WhatsApp o en un correo.'))
    } catch {
      toast(t('Liga lista: cópiala de la lista de abajo.'))
    }
  }

  return (
    <div className="px-4 pb-4 flex flex-col gap-3 border-b border-brand-border">
      <p className="text-xs text-brand-muted">
        {t('Pago en línea con {proveedor}. El pago se registra solo cuando {proveedor} confirma que se pagó.', { proveedor: proveedor ?? '' })}
      </p>
      <div className="flex items-end gap-2">
        <div className="w-32">
          <Input label={t('Monto (MXN)')} type="number" min={1} value={monto} onChange={(e) => setMonto(e.target.value)} />
        </div>
        <Button size="sm" onClick={crear} disabled={creando}
          leftIcon={creando ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}>
          {t('Crear liga de pago')}
        </Button>
      </div>
      {cobros.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs">
          {cobros.slice(0, 5).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span>{formatDateTime(c.created_at)} · {formatMxn(c.amount)} · {ESTADO[c.estado] ? t(ESTADO[c.estado]) : c.estado}</span>
              {c.estado === 'pendiente' && c.url && (
                <Button size="sm" variant="ghost" leftIcon={<Copy size={12} />} onClick={() => copiar(c.url!)}>
                  {t('Copiar liga')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
