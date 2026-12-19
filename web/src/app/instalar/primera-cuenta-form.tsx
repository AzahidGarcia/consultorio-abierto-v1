'use client'

import * as React from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { crearPrimeraCuenta } from './actions'

// Formulario de la primera cuenta de coordinación (solo aparece cuando
// todavía no existe ninguna). La clave de instalación es CLAVE_INSTALACION.
export function PrimeraCuentaForm() {
  const [form, setForm] = React.useState({ clave: '', nombre: '', usuario: '', correo: '', contrasena: '' })
  const [error, setError] = React.useState<string | null>(null)
  const [enviando, setEnviando] = React.useState(false)
  const [listo, setListo] = React.useState(false)

  const cambiar = (campo: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }))

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      const r = await crearPrimeraCuenta(form)
      if (r.ok) setListo(true)
      else setError(r.error)
    } catch {
      setError('Error de conexión. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  if (listo) {
    return (
      <div className="rounded-xl border border-brand-teal/30 bg-brand-teal/10 p-4 text-sm text-brand-text">
        Cuenta creada. Entra con tu <strong>usuario</strong> y tu contraseña.
        <div><Link href="/login" className="inline-block mt-3 underline text-brand-teal">Ir a iniciar sesión</Link></div>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      {error && <p role="alert" className="text-sm text-brand-red bg-brand-red/10 rounded-lg px-3 py-2">{error}</p>}
      <Input label="Clave de instalación (CLAVE_INSTALACION)" type="password" autoComplete="off" required value={form.clave} onChange={cambiar('clave')} />
      <Input label="Tu nombre" autoComplete="name" required value={form.nombre} onChange={cambiar('nombre')} />
      <Input label="Usuario para entrar (ej. coordinacion)" autoComplete="username" required value={form.usuario} onChange={cambiar('usuario')} />
      <Input label="Correo" type="email" autoComplete="email" required value={form.correo} onChange={cambiar('correo')} />
      <Input label="Contraseña (mínimo 12 caracteres)" type="password" autoComplete="new-password" required minLength={12} value={form.contrasena} onChange={cambiar('contrasena')} />
      <Button type="submit" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta de coordinación'}</Button>
    </form>
  )
}
