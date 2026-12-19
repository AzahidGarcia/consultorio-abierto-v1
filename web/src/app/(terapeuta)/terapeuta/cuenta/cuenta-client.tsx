'use client'

import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from '@/components/ui/toast'

export function CuentaClient() {
  const [form, setForm] = React.useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [loading, setLoading] = React.useState(false)

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (form.new_password !== form.confirm_password) {
      toast.error('Las contraseñas nuevas no coinciden.')
      return
    }
    if (form.new_password.length < 8) {
      toast.error('La nueva contraseña debe tener al menos 8 caracteres.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/users/me/change-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: form.current_password,
          new_password: form.new_password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? 'No se pudo cambiar la contraseña.')
        return
      }
      toast.success('Contraseña actualizada correctamente.')
      setForm({ current_password: '', new_password: '', confirm_password: '' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Cambiar contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Input
              label="Contraseña actual"
              type="password"
              required
              autoComplete="current-password"
              value={form.current_password}
              onChange={set('current_password')}
            />
            <Input
              label="Nueva contraseña"
              type="password"
              required
              autoComplete="new-password"
              value={form.new_password}
              onChange={set('new_password')}
            />
            <Input
              label="Confirmar nueva contraseña"
              type="password"
              required
              autoComplete="new-password"
              value={form.confirm_password}
              onChange={set('confirm_password')}
            />
            <Button type="submit" loading={loading} fullWidth>
              Actualizar contraseña
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
