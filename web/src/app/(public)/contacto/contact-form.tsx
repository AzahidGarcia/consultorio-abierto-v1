'use client'

import * as React from 'react'
import { Input, Textarea } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'

export function ContactForm() {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)
  const [done, setDone] = React.useState(false)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setLoading(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fd.get('name'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          message: fd.get('message'),
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data?.error || t('No pudimos enviar el mensaje.'))
        return
      }
      setDone(true)
      toast.success(t('Mensaje enviado. Te contactaremos pronto.'))
    } catch {
      toast.error(t('Error de red. Intenta de nuevo.'))
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <Card className="glass-surface border-brand-teal/20 auth-card-enter">
        <CardContent className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-brand-teal/15 flex items-center justify-center mx-auto mb-4">
            <svg xmlns={t('http://www.w3.org/2000/svg')} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-teal"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3 className="font-titulos text-xl font-semibold text-brand-teal">
            {t('¡Gracias!')}
          </h3>
          <p className="mt-2 text-sm text-brand-muted">
            {t('Recibimos tu mensaje. Te responderá una persona del equipo a la brevedad.')}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={onSubmit} className="glass-surface rounded-2xl p-6 md:p-8 flex flex-col gap-4">
      <Input
        label={t('Nombre')}
        name="name"
        required
        minLength={2}
        maxLength={120}
      />
      <Input
        label={t('Correo electrónico')}
        name="email"
        type="email"
        required
        maxLength={160}
      />
      <Input
        label={t('Teléfono (opcional)')}
        name="phone"
        type="tel"
        maxLength={20}
      />
      <Textarea
        label={t('Tu mensaje')}
        name="message"
        required
        minLength={10}
        maxLength={2000}
        rows={5}
        placeholder={t('Cuéntanos brevemente en qué podemos ayudarte.')}
      />
      <p className="text-xs text-brand-muted">
        {t('Tu información se guarda de manera confidencial. No la compartimos con terceros.')}
      </p>
      <Button type="submit" loading={loading} size="lg">
        {t('Enviar mensaje')}
      </Button>
    </form>
  )
}
