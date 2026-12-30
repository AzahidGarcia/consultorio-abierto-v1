'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { verificarCodigoAction, cancelarSegundoPasoAction, type VerificarState } from './actions'
import { useT } from '@/lib/idiomas/cliente'

const initialState: VerificarState = { error: null }

export function VerificarForm() {
  const { t } = useT()
  const [state, formAction] = useActionState(verificarCodigoAction, initialState)
  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} className="flex flex-col gap-4">
        {state.error && (
          <div role="alert" className="rounded-lg border border-brand-red/30 bg-brand-red/10 px-3 py-2 text-sm text-brand-red">
            {state.error}
          </div>
        )}
        <Input
          label={t('Código de 6 dígitos')}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          autoFocus
        />
        <Enviar />
      </form>
      <form action={cancelarSegundoPasoAction}>
        <button type="submit" className="w-full text-xs text-brand-muted hover:text-brand-teal">
          {t('Cancelar y cerrar sesión')}
        </button>
      </form>
    </div>
  )
}

function Enviar() {
  const { t } = useT()
  const { pending } = useFormStatus()
  return (
    <Button type="submit" loading={pending} fullWidth size="lg">
      {t('Verificar')}
    </Button>
  )
}
