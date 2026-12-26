'use client'

import * as React from 'react'
import { CheckCircle2, Loader2, Heart } from 'lucide-react'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/layout/logo'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'
import { opciones, RANGO_MENOR } from '@/config/opciones'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'
import { DIAS_SEMANA } from '@/lib/labels'

interface Therapist { id: string; preferred_name: string | null; full_name: string; specialties: string[] }
interface Props { therapists: Therapist[] }

// '< 18' solo aparece si la instalación acepta menores en línea (config/opciones.ts)
const AGE_OPTIONS = [...(opciones.aceptaMenores ? [RANGO_MENOR] : []), '18-24', '25-34', '35-44', '45-54', '55-64', '65+']

// Nombre legible de cada campo, para los mensajes de error del servidor.
const FIELD_LABELS: Record<string, Texto> = {
  full_name: marca('nombre legal'),
  preferred_name: marca('cómo te gusta que te llamen'),
  age_range: marca('edad'),
  phone: marca('teléfono'),
  email: marca('email'),
  emergency_contact_name: marca('nombre del contacto de emergencia'),
  emergency_contact_phone: marca('teléfono del contacto de emergencia'),
  reason_for_consultation: marca('qué te trae a buscar apoyo'),
  additional_info: marca('algo más que quieras compartir'),
  privacy_consent: marca('aviso de privacidad'),
  guardian_name: marca('madre, padre o tutor'),
}

export function SolicitudForm({ therapists }: Props) {
  const { t } = useT()
  const [step, setStep] = React.useState<'form' | 'sent'>('form')
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [form, setForm] = React.useState({
    full_name: '', preferred_name: '', age_range: '',
    phone: '', email: '', emergency_contact_name: '',
    emergency_contact_phone: '', reason_for_consultation: '',
    preferred_therapist_id: '', preferred_days: [] as string[], additional_info: '',
    // Consentimiento expreso para tratar datos de salud (LFPDPPP art. 9)
    privacy_consent: false,
    // Solo si la persona es menor de edad (y la instalación lo permite)
    guardian_name: '', guardian_phone: '', guardian_consent: false,
  })
  const esMenor = form.age_range === RANGO_MENOR

  const toggleDay = (day: string) => {
    setForm((p) => ({
      ...p, preferred_days: p.preferred_days.includes(day)
        ? p.preferred_days.filter((d) => d !== day)
        : [...p.preferred_days, day],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.full_name || !form.preferred_name || !form.phone || !form.emergency_contact_name || !form.emergency_contact_phone) {
      setError(t('Por favor completa todos los campos obligatorios (*).'))
      return
    }
    if (esMenor && (!form.guardian_name || !form.guardian_phone || !form.guardian_consent)) {
      setError(t('Para una persona menor de edad necesitamos los datos y el consentimiento de su madre, padre o tutor.'))
      return
    }
    if (!form.privacy_consent) {
      setError(t('Para enviar la solicitud necesitamos que aceptes el aviso de privacidad.'))
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/intake', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          preferred_therapist_id: form.preferred_therapist_id || null,
          age_range: form.age_range || null,
          email: form.email || null,
          reason_for_consultation: form.reason_for_consultation || null,
          additional_info: form.additional_info || null,
          guardian_name: esMenor ? form.guardian_name : null,
          guardian_phone: esMenor ? form.guardian_phone : null,
          guardian_consent: esMenor ? form.guardian_consent : undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        // El servidor dice qué campos fallaron: se nombran para que la
        // persona sepa qué corregir en vez de un "Datos inválidos" genérico.
        const fields = Object.keys(json?.details ?? {})
          .map((k) => FIELD_LABELS[k] ? t(FIELD_LABELS[k]) : k)
        setError(fields.length > 0
          ? t('Revisa estos campos: {campos}.', { campos: fields.join(', ') })
          : json?.error || t('Error al enviar la solicitud.'))
        return
      }
      setStep('sent')
    } catch { setError(t('Error de conexión. Intenta de nuevo.'))
    } finally { setSaving(false) }
  }

  if (step === 'sent') {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center auth-card-enter">
          <div className="mb-6 flex justify-center">
            <div className="p-5 rounded-2xl bg-brand-teal/12 border border-brand-teal/25">
              <CheckCircle2 size={52} className="text-brand-teal" />
            </div>
          </div>
          <h1 className="font-titulos text-3xl font-bold text-brand-text mb-3">{t('¡Solicitud enviada!')}</h1>
          <p className="text-brand-muted mb-2 leading-relaxed">{t('Tu información fue recibida por el equipo de coordinación de {nombre}.', { nombre: siteConfig.name })}</p>
          <p className="text-sm text-brand-muted">{t('Nos pondremos en contacto contigo en los próximos días.')}</p>
          <div className="mt-10 flex justify-center">
            <Logo size="sm" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-brand-bg py-10 px-4 overflow-hidden">
      {/* Ambient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(55% 40% at 80% 0%, color-mix(in srgb, var(--brand-teal) 7%, transparent), transparent 70%), radial-gradient(45% 35% at 10% 80%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
        }}
      />
      <div className="relative max-w-xl mx-auto">
        <div className="flex flex-col items-center gap-3 mb-10 text-center">
          <Logo size="md" />
          <div className="p-3 rounded-2xl bg-brand-teal/10 border border-brand-teal/20">
            <Heart size={26} className="text-brand-teal" />
          </div>
          <h1 className="font-titulos text-2xl font-bold text-brand-text">{t('Solicitud de atención')}</h1>
          <p className="text-brand-muted text-sm max-w-sm leading-relaxed">
            {t('{bienvenida}. Llena este formulario para solicitar {servicio} en {nombre}.', { bienvenida: t(T.bienvenida), nombre: siteConfig.name })}
            El equipo de coordinación se pondrá en contacto contigo.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-surface-strong rounded-2xl p-6 md:p-8 flex flex-col gap-5">
          {error && <p role="alert" className="text-sm text-brand-red bg-brand-red/10 rounded-lg px-3 py-2">{error}</p>}

          <div className="border-b border-brand-border pb-4">
            <h2 className="font-titulos font-semibold text-brand-text mb-4 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-brand-teal/20 border border-brand-teal/40 flex items-center justify-center text-xs text-brand-teal font-bold">1</span>
              {t('Datos personales')}
            </h2>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label={t('Nombre legal *')} autoComplete="name" required value={form.full_name} onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))} />
                <Input label={t('¿Cómo te gusta que te llamen? *')} autoComplete="nickname" required value={form.preferred_name} onChange={(e) => setForm((p) => ({ ...p, preferred_name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label={t('Teléfono *')} type="tel" autoComplete="tel" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
                <Input label={t('Email')} type="email" autoComplete="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <SelectField label={t('Edad')} value={form.age_range} onValueChange={(v) => setForm((p) => ({ ...p, age_range: v }))}
                options={[{ value: '', label: t('Selecciona…') }, ...AGE_OPTIONS.map((a) => ({ value: a, label: a }))]} />
              {!opciones.aceptaMenores && (
                <p className="text-xs text-brand-muted">
                  {t('Si la persona tiene menos de 18 años, escríbenos a {contactEmail} para atenderla junto con su madre, padre o tutor.', { contactEmail: siteConfig.contactEmail })}
                </p>
              )}
              {esMenor && (
                <div className="flex flex-col gap-3 rounded-lg border border-brand-border p-3">
                  <p className="text-xs text-brand-muted">{t('Persona menor de edad: necesitamos a su madre, padre o tutor.')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Nombre de madre, padre o tutor *')} autoComplete="off" value={form.guardian_name}
                      onChange={(e) => setForm((p) => ({ ...p, guardian_name: e.target.value }))} />
                    <Input label={t('Su teléfono *')} type="tel" autoComplete="off" value={form.guardian_phone}
                      onChange={(e) => setForm((p) => ({ ...p, guardian_phone: e.target.value }))} />
                  </div>
                  <label className="flex items-start gap-3 text-sm text-brand-text">
                    <input type="checkbox" checked={form.guardian_consent}
                      onChange={(e) => setForm((p) => ({ ...p, guardian_consent: e.target.checked }))}
                      className="mt-1 h-4 w-4 accent-brand-teal" />
                    <span>{t('Soy la madre, padre o tutor, leí el aviso de privacidad y autorizo el tratamiento de los datos de la persona menor de edad. *')}</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="border-b border-brand-border pb-4">
            <h2 className="font-titulos font-semibold text-brand-text mb-4 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-brand-teal/20 border border-brand-teal/40 flex items-center justify-center text-xs text-brand-teal font-bold">2</span>
              {t('Contacto de emergencia')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Nombre *')} autoComplete="off" required value={form.emergency_contact_name} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_name: e.target.value }))} />
              <Input label={t('Teléfono *')} type="tel" autoComplete="off" required value={form.emergency_contact_phone} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_phone: e.target.value }))} />
            </div>
          </div>

          <div className="border-b border-brand-border pb-4">
            <h2 className="font-titulos font-semibold text-brand-text mb-4 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-brand-teal/20 border border-brand-teal/40 flex items-center justify-center text-xs text-brand-teal font-bold">3</span>
              {t('Sobre tu proceso')}
            </h2>
            <div className="flex flex-col gap-4">
              <Textarea label={t('¿Qué te trae a buscar apoyo? (opcional)')} value={form.reason_for_consultation}
                placeholder={t('Puedes escribir tanto o tan poco como quieras.')}
                onChange={(e) => setForm((p) => ({ ...p, reason_for_consultation: e.target.value }))} />
              {therapists.length > 0 && (
                <SelectField label={t('¿Tienes preferencia de {profesional}?')} value={form.preferred_therapist_id}
                  onValueChange={(v) => setForm((p) => ({ ...p, preferred_therapist_id: v }))}
                  options={[{ value: '', label: t('Sin preferencia') }, ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))]} />
              )}
            </div>
          </div>

          <div>
            <h2 className="font-titulos font-semibold text-brand-text mb-3">{t('Disponibilidad (opcional)')}</h2>
            <p className="text-xs text-brand-muted mb-3">{t('¿Qué días podrías asistir?')}</p>
            <div className="flex flex-wrap gap-2">
              {DIAS_SEMANA.slice(0, 6).map((day) => {
                const active = form.preferred_days.includes(day)
                return (
                  <button key={day} type="button" onClick={() => toggleDay(day)} aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${active ? 'bg-brand-teal/15 border-brand-teal text-brand-teal' : 'border-brand-border text-brand-muted hover:border-brand-teal/40'}`}>
                    {t(day)}
                  </button>
                )
              })}
            </div>
          </div>

          <Textarea label={t('¿Algo más que quieras compartir? (opcional)')} value={form.additional_info}
            onChange={(e) => setForm((p) => ({ ...p, additional_info: e.target.value }))} />

          <label className="flex items-start gap-3 text-sm text-brand-text">
            <input
              type="checkbox"
              required
              checked={form.privacy_consent}
              onChange={(e) => setForm((p) => ({ ...p, privacy_consent: e.target.checked }))}
              className="mt-1 h-4 w-4 accent-brand-teal"
            />
            <span>
              {t('Leí el')}{' '}<Trans texto={t('<1>aviso de privacidad</1> y doy mi consentimiento expreso para que {nombre} trate mis datos, incluidos los sensibles (como los de salud), para dar seguimiento a esta solicitud. *', { nombre: siteConfig.name })} partes={[<a href="/aviso-de-privacidad" target="_blank" rel="noopener noreferrer" className="text-brand-teal underline" />]} />
            </span>
          </label>

          <Button type="submit" disabled={saving} size="lg"
            leftIcon={saving ? <Loader2 size={18} className="animate-spin" /> : undefined}>
            {saving ? t('Enviando…') : t('Enviar solicitud')}
          </Button>

          <p className="text-xs text-brand-muted text-center">
            {t('Tu información es confidencial y solo será vista por el equipo de coordinación de {nombre}.', { nombre: siteConfig.name })}
          </p>
        </form>
      </div>
    </div>
  )
}
