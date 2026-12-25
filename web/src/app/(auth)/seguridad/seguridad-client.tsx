'use client'

import * as React from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { createBrowserClient } from '@/lib/supabase/browser'
import { useT } from '@/lib/idiomas/cliente'
import { Trans } from '@/lib/idiomas/trans'

type Estado =
  | { paso: 'cargando' }
  | { paso: 'inactiva' }
  | { paso: 'activa'; factorId: string }
  | { paso: 'enrolando'; factorId: string; qr: string; secreto: string }

// Alta y baja de la verificación en dos pasos con la API de MFA de Supabase
// (TOTP, gratis en todos los planes). No guarda nada en nuestras tablas:
// los factores viven en auth.mfa_factors.
export function SeguridadClient({ volverA }: { volverA: string }) {
  const { t } = useT()
  const [estado, setEstado] = React.useState<Estado>({ paso: 'cargando' })
  const [codigo, setCodigo] = React.useState('')
  const [ocupado, setOcupado] = React.useState(false)

  const cargar = React.useCallback(async () => {
    const { data, error } = await createBrowserClient().auth.mfa.listFactors()
    if (error) { toast.error(t('No se pudo leer tu configuración.')); return }
    const verificado = data.totp.find((f) => f.status === 'verified')
    setEstado(verificado ? { paso: 'activa', factorId: verificado.id } : { paso: 'inactiva' })
  }, [])

  React.useEffect(() => { void cargar() }, [cargar])

  const activar = async () => {
    setOcupado(true)
    try {
      const supabase = createBrowserClient()
      // Borra intentos anteriores que nunca se confirmaron (Supabase no deja
      // tener varios factores sin verificar con el mismo nombre).
      const { data: lista } = await supabase.auth.mfa.listFactors()
      for (const f of lista?.all ?? []) {
        if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id })
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: t('App autenticadora'),
      })
      if (error || !data) { toast.error(t('No se pudo iniciar la activación.')); return }
      setCodigo('')
      setEstado({ paso: 'enrolando', factorId: data.id, qr: data.totp.qr_code, secreto: data.totp.secret })
    } finally {
      setOcupado(false)
    }
  }

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (estado.paso !== 'enrolando') return
    setOcupado(true)
    try {
      const { error } = await createBrowserClient().auth.mfa.challengeAndVerify({
        factorId: estado.factorId,
        code: codigo.replace(/\s/g, ''),
      })
      if (error) { toast.error(t('El código no coincide. Revisa la hora de tu celular e intenta de nuevo.')); return }
      toast.success(t('Verificación en dos pasos activada.'))
      await cargar()
    } finally {
      setOcupado(false)
    }
  }

  const desactivar = async () => {
    if (estado.paso !== 'activa') return
    if (!window.confirm(t('¿Quitar la verificación en dos pasos? Tu cuenta quedará protegida solo con la contraseña.'))) return
    setOcupado(true)
    try {
      const { error } = await createBrowserClient().auth.mfa.unenroll({ factorId: estado.factorId })
      if (error) { toast.error(t('No se pudo quitar. Cierra sesión, entra con tu código e intenta de nuevo.')); return }
      toast.success(t('Verificación en dos pasos desactivada.'))
      await cargar()
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {estado.paso === 'cargando' && <p className="text-sm text-brand-muted text-center">{t('Cargando…')}</p>}

      {estado.paso === 'inactiva' && (
        <Button onClick={activar} loading={ocupado} fullWidth size="lg">
          {t('Activar verificación en dos pasos')}
        </Button>
      )}

      {estado.paso === 'enrolando' && (
        <form onSubmit={confirmar} className="flex flex-col gap-4">
          <ol className="text-sm text-brand-text list-decimal pl-5 space-y-1">
            <li>{t('Instala una app autenticadora en tu celular si no tienes una.')}</li>
            <li>{t('En la app, agrega una cuenta y escanea este código QR.')}</li>
            <li>{t('Escribe abajo el código de 6 dígitos que aparece.')}</li>
          </ol>
          {/* El QR es una imagen SVG en data URL generada por Supabase. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={estado.qr} alt={t('Código QR para tu app autenticadora')} className="mx-auto h-48 w-48 rounded-lg bg-white p-2" />
          <p className="text-xs text-brand-muted text-center break-all">
            <Trans texto={t('¿No puedes escanear? Escribe esta clave en la app: <1>{secreto}</1>', { secreto: estado.secreto })} partes={[<span className="font-mono text-brand-text" />]} />
          </p>
          <Input
            label={t('Código de 6 dígitos')}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            maxLength={7}
            required
          />
          <Button type="submit" loading={ocupado} fullWidth size="lg">{t('Confirmar y activar')}</Button>
        </form>
      )}

      {estado.paso === 'activa' && (
        <>
          <p role="status" className="rounded-lg border border-brand-teal/30 bg-brand-teal/10 px-3 py-2 text-sm text-brand-teal text-center">
            {t('Activa. Al entrar, el sistema te pedirá el código de tu app.')}
          </p>
          <Button variant="ghost" onClick={desactivar} loading={ocupado} fullWidth>
            {t('Quitar verificación en dos pasos')}
          </Button>
        </>
      )}

      <Link href={volverA} className="text-xs text-brand-muted hover:text-brand-teal text-center">
        {t('Volver al sistema')}
      </Link>
    </div>
  )
}
