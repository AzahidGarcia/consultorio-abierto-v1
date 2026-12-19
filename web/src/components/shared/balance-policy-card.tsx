'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SelectField } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { BALANCE_POLICY_LABEL } from '@/lib/labels'

interface Props {
  therapistId: string
  initialPolicy: 'arrastrar' | 'liquidar'
}

const POLICY_OPTIONS = [
  {
    value: 'arrastrar',
    label: BALANCE_POLICY_LABEL.arrastrar,
  },
  {
    value: 'liquidar',
    label: BALANCE_POLICY_LABEL.liquidar,
  },
]

const POLICY_DESC: Record<string, string> = {
  arrastrar: 'El adeudo de efectivo se descuenta de tus próximos cortes hasta saldarse.',
  liquidar:  'Depositas el adeudo cada semana. Si no depositas, el saldo se arrastra y queda como vencido.',
}

export function BalancePolicyCard({ therapistId, initialPolicy }: Props) {
  const [policy, setPolicy] = React.useState<'arrastrar' | 'liquidar'>(initialPolicy)
  const [saving, setSaving] = React.useState(false)

  const handleChange = async (value: string) => {
    const next = value as 'arrastrar' | 'liquidar'
    if (next === policy) return
    setSaving(true)
    try {
      const res = await fetch(`/api/therapists/${therapistId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ balance_policy: next }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || 'No se pudo actualizar la política.')
        return
      }
      setPolicy(next)
      toast.success('Política de saldo actualizada. Aplica desde el próximo corte.')
    } catch {
      toast.error('Error de red.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Política de saldo de efectivo</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <SelectField
          label=""
          value={policy}
          onValueChange={handleChange}
          options={POLICY_OPTIONS}
        />
        <p className="text-xs text-brand-muted leading-snug">
          {POLICY_DESC[policy]}
        </p>
        {saving && <p className="text-xs text-brand-muted">Guardando…</p>}
        <p className="text-xs text-brand-muted border-t border-brand-border pt-2">
          Los cambios aplican desde el <strong>siguiente corte semanal</strong>, nunca retroactivo.
        </p>
      </CardContent>
    </Card>
  )
}
