'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SelectField } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { BALANCE_POLICY_LABEL } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto, traducirOpciones } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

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

const POLICY_DESC: Record<string, Texto> = {
  arrastrar: marca('El adeudo de efectivo se descuenta de tus próximos cortes hasta saldarse.'),
  liquidar:  marca('Depositas el adeudo cada semana. Si no depositas, el saldo se arrastra y queda como vencido.'),
}

export function BalancePolicyCard({ therapistId, initialPolicy }: Props) {
  const { t } = useT()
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
        toast.error(j?.error || t('No se pudo actualizar la política.'))
        return
      }
      setPolicy(next)
      toast.success(t('Política de saldo actualizada. Aplica desde el próximo corte.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{t('Política de saldo de efectivo')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <SelectField
          label=""
          value={policy}
          onValueChange={handleChange}
          options={traducirOpciones(t, POLICY_OPTIONS)}
        />
        <p className="text-xs text-brand-muted leading-snug">
          {t(POLICY_DESC[policy])}
        </p>
        {saving && <p className="text-xs text-brand-muted">{t('Guardando…')}</p>}
        <p className="text-xs text-brand-muted border-t border-brand-border pt-2">
          <Trans texto={t('Los cambios aplican desde el <1>siguiente corte semanal</1>, nunca retroactivo.')} partes={[<strong />]} />
        </p>
      </CardContent>
    </Card>
  )
}
