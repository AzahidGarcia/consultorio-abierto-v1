'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { createBrowserClient } from '@/lib/supabase/browser'
import { T } from '@/config/nichos'
import { useT } from '@/lib/idiomas/cliente'

// Ruta de inicio según el rol (misma lógica que defaultRouteForRole en lib/auth.ts,
// que no se puede importar en un componente cliente).
function homeForRole(role: string | null | undefined): string {
  if (role === 'admin') return '/terapeuta/dashboard'
  if (role === 'readonly') return '/admin/reportes'
  if (role === 'calendar') return '/calendario'
  return '/admin/dashboard'
}

export function CambiarContrasenaForm({ requireCurrent }: { requireCurrent: boolean }) {
  const { t } = useT()
  const router = useRouter()
  const [loading, setLoading] = React.useState(false)
  const [current, setCurrent] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  // true cuando se llegó desde el enlace de recuperación del correo
  const [recovery, setRecovery] = React.useState(false)

  // Enlace de recuperación: Supabase redirige con ?code=... (flujo PKCE).
  // Se canjea el código por una sesión de recuperación en el navegador.
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // /auth/confirm ya validó el enlace y abrió la sesión de recuperación.
    if (params.get('recuperacion') === '1') {
      setRecovery(true)
      window.history.replaceState(null, '', window.location.pathname)
      return
    }
    // Enlaces anteriores que llegaban directo aquí con ?code=...
    const code = params.get('code')
    if (!code) return
    const supabase = createBrowserClient()
    supabase.auth.exchangeCodeForSession(code).then(({ error: exErr }) => {
      if (exErr) {
        setError(t('El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo.'))
        return
      }
      setRecovery(true)
      // Quita el código de la URL para que no se reutilice al recargar
      window.history.replaceState(null, '', window.location.pathname)
    })
  }, [])

  const showCurrent = requireCurrent && !recovery

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) { setError(t('La contraseña debe tener al menos 8 caracteres.')); return }
    if (password !== confirm) { setError(t('Las contraseñas no coinciden.')); return }
    if (showCurrent && !current) { setError(t('Escribe tu contraseña actual.')); return }

    setLoading(true)
    try {
      if (recovery) {
        // Sesión de recuperación: se actualiza directamente con Supabase Auth
        const supabase = createBrowserClient()
        const { error: upErr } = await supabase.auth.updateUser({ password })
        if (upErr) { setError(t('No se pudo actualizar la contraseña.')); return }
        toast.success(t('Contraseña actualizada.'))
        router.replace('/login')
        router.refresh()
        return
      }

      const res = await fetch('/api/users/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(showCurrent ? { password, current_password: current } : { password }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setError(j?.error || t('No se pudo actualizar la contraseña.'))
        return
      }
      const j = await res.json().catch(() => ({}))
      toast.success(t('Contraseña actualizada. {bienvenida}.', { bienvenida: t(T.bienvenida) }))
      router.replace(homeForRole(j?.role))
      router.refresh()
    } catch {
      setError(t('Error de red. Inténtalo de nuevo.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && (
        <div role="alert" className="rounded-lg border border-brand-red/30 bg-brand-red/10 px-3 py-2 text-sm text-brand-red">
          {error}
        </div>
      )}
      {showCurrent && (
        <Input
          label={t('Contraseña actual')}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
        />
      )}
      <Input
        label={t('Nueva contraseña')}
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t('mínimo 8 caracteres')}
        required
      />
      <Input
        label={t('Confirmar contraseña')}
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={t('repite la contraseña')}
        required
      />
      <Button type="submit" loading={loading} fullWidth size="lg">
        {t('Establecer contraseña')}
      </Button>
    </form>
  )
}
