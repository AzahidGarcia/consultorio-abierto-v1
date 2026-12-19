'use client'

import * as React from 'react'
import { useFormStatus } from 'react-dom'
import { useActionState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { loginAction, type LoginState } from './actions'

const initialState: LoginState = { error: null }

export function LoginForm({ initialReason }: { initialReason?: string }) {
  const [state, formAction] = useActionState(loginAction, initialState)
  const banner = bannerForReason(initialReason)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {banner && (
        <div className="rounded-lg border border-brand-yellow/30 bg-brand-yellow/10 px-3 py-2 text-sm text-brand-yellow">
          {banner}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-brand-red/30 bg-brand-red/10 px-3 py-2 text-sm text-brand-red"
        >
          {state.error}
        </div>
      )}
      <Input
        label="Nombre de usuario"
        name="username"
        type="text"
        required
        autoComplete="username"
        placeholder="tu_usuario"
      />
      <Input
        label="Contraseña"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="••••••••"
      />
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="remember"
          name="remember"
          value="1"
          className="h-4 w-4 rounded border-brand-border accent-brand-teal cursor-pointer"
        />
        <label htmlFor="remember" className="text-sm text-brand-muted cursor-pointer select-none">
          Mantener sesión iniciada
        </label>
      </div>
      <SubmitButton />
      <div className="flex items-center justify-between text-xs text-brand-muted">
        <Link
          href="/recuperar"
          className="hover:text-brand-teal transition-colors"
        >
          Olvidé mi contraseña
        </Link>
        <Link href="/" className="hover:text-brand-teal transition-colors">
          Volver al inicio
        </Link>
      </div>
    </form>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" loading={pending} fullWidth size="lg">
      Iniciar sesión
    </Button>
  )
}

function bannerForReason(reason?: string): string | null {
  switch (reason) {
    case 'timeout':
      return 'Tu sesión expiró por inactividad. Vuelve a iniciar sesión.'
    case 'expired':
      return 'Tu sesión venció. Vuelve a iniciar sesión.'
    case 'inactive':
      return 'Tu cuenta está inactiva. Contacta a la coordinación.'
    default:
      return null
  }
}
