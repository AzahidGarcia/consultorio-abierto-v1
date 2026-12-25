'use client'

import * as React from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { createBrowserClient } from '@/lib/supabase/browser'
import { useT } from '@/lib/idiomas/cliente'

export function RecuperarForm() {
  const { t } = useT()
  const [email, setEmail] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [sent, setSent] = React.useState(false)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    try {
      const supabase = createBrowserClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        // /auth/confirm valida el enlace y abre /cambiar-contrasena.
        // Agrega https://TU-DOMINIO/** a "Redirect URLs" en Supabase Auth.
        redirectTo: `${window.location.origin}/auth/confirm`,
      })
      // Solo se avisa del límite de envíos; cualquier otro error se oculta
      // para no revelar qué correos tienen cuenta.
      if (error && error.status === 429) {
        toast.error(t('Se pidieron demasiados correos. Espera unos minutos e intenta de nuevo.'))
        return
      }
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="text-center">
        <p className="text-sm text-brand-text">
          {t('Si esa cuenta existe, recibirás un correo con instrucciones.')}
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block text-sm text-brand-teal hover:underline"
        >
          {t('Volver al inicio de sesión')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input
        label={t('Correo electrónico')}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" loading={loading} fullWidth size="lg">
        {t('Enviar enlace')}
      </Button>
      <Link
        href="/login"
        className="text-xs text-brand-muted hover:text-brand-teal text-center"
      >
        {t('Volver al inicio de sesión')}
      </Link>
    </form>
  )
}
