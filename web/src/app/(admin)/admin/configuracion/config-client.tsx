'use client'

import * as React from 'react'
import { Settings, Percent, Clock, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import type { Idiomas } from '@/lib/idiomas/catalogos'
import { traducirSiEsDeFabrica, marcaTexto } from '@/lib/idiomas/nucleo'
import { TEXTOS_PARAMETROS } from '@/lib/labels'

type ConfigRow = {
  key: string
  value: number
  label: string
  description: string | null
  updated_at: string | null
}

interface FieldSpec {
  key: string
  min: number
  max: number
  step: number
  suffix: string
  preview?: (val: number, t: Idiomas['t']) => string
}

const FIELDS: FieldSpec[] = [
  {
    key: 'transfer_therapist_pct',
    min: 0, max: 100, step: 1, suffix: '%',
    preview: (v, t) => t('{Profesional} {pct}% · {Organizacion} {resto}% (aplica a efectivo y transferencia)', { pct: v, resto: 100 - v }),
  },
  {
    key: 'fee_threshold',
    min: 0, max: 10000, step: 50, suffix: 'MXN',
    preview: (v, t) => t('Cuotas < ${monto}: 100% para {profesional}. Cuotas ≥ ${monto}: aplica el reparto.', { monto: v }),
  },
  { key: 'session_duration_minutes', min: 15, max: 180, step: 5, suffix: marcaTexto('min') },
  { key: 'note_min_chars', min: 10, max: 2000, step: 10, suffix: marcaTexto('chars') },
  { key: 'approval_expiry_hours', min: 1, max: 720, step: 1, suffix: marcaTexto('h') },
  { key: 'cancellation_notice_hours', min: 1, max: 168, step: 1, suffix: marcaTexto('h') },
  {
    key: 'calendar_start_hour',
    min: 0, max: 12, step: 1, suffix: marcaTexto('h'),
    preview: (v, t) => t('Calendario inicia a las {hora}:00', { hora: String(v).padStart(2, '0') }),
  },
  {
    key: 'calendar_end_hour',
    min: 13, max: 27, step: 1, suffix: marcaTexto('h'),
    preview: (v, t) => v > 24
      ? t('Calendario termina a las {hora}:00 del día siguiente', { hora: String(v - 24).padStart(2, '0') })
      : t('Calendario termina a las {hora}:00', { hora: String(v).padStart(2, '0') }),
  },
]

const SECTION_ICONS: Record<string, React.ElementType> = {
  transfer_therapist_pct: Percent,
  fee_threshold: Percent,
  calendar_start_hour: Clock,
  calendar_end_hour: Clock,
  session_duration_minutes: Clock,
  note_min_chars: FileText,
  approval_expiry_hours: AlertTriangle,
  cancellation_notice_hours: AlertTriangle,
}

export function ConfigClient({ initialConfig }: { initialConfig: ConfigRow[] }) {
  const { t } = useT()
  const [values, setValues] = React.useState<Record<string, string>>(() => {
    const map: Record<string, string> = {}
    for (const row of initialConfig) map[row.key] = String(row.value)
    return map
  })
  const [saving, setSaving] = React.useState<string | null>(null)
  const [saved, setSaved] = React.useState<Record<string, boolean>>({})

  const configMap = Object.fromEntries(initialConfig.map((r) => [r.key, r]))

  const handleSave = async (key: string) => {
    const spec = FIELDS.find((f) => f.key === key)
    if (!spec) return
    const num = Number(values[key])
    if (Number.isNaN(num) || num < spec.min || num > spec.max) {
      toast.error(t('Valor fuera del rango permitido ({min}–{max}).', { min: spec.min, max: spec.max }))
      return
    }
    setSaving(key)
    try {
      const res = await fetch('/api/system-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value: num }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || t('Error al guardar.'))
        return
      }
      setSaved((prev) => ({ ...prev, [key]: true }))
      toast.success(t('Configuración guardada.'))
      setTimeout(() => setSaved((prev) => ({ ...prev, [key]: false })), 2500)
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setSaving(null)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent, key: string) => {
    if (e.key === 'Enter') handleSave(key)
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {FIELDS.map((spec) => {
        const row = configMap[spec.key]
        if (!row) return null
        const Icon = SECTION_ICONS[spec.key] ?? Settings
        const val = values[spec.key] ?? ''
        const num = Number(val)
        const isDirty = !Number.isNaN(num) && num !== row.value
        const isInvalid = Number.isNaN(num) || num < spec.min || num > spec.max
        const isSaving = saving === spec.key
        const isSaved = saved[spec.key]

        return (
          <Card key={spec.key} className="flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-brand-text">
                <span className="p-1.5 rounded-lg bg-brand-teal/10 text-brand-teal">
                  <Icon size={14} />
                </span>
                {traducirSiEsDeFabrica(t, row.label, TEXTOS_PARAMETROS)}
              </CardTitle>
              {row.description && (
                <p className="text-xs text-brand-muted leading-snug mt-1">{traducirSiEsDeFabrica(t, row.description, TEXTOS_PARAMETROS)}</p>
              )}
            </CardHeader>

            <CardContent className="flex flex-col gap-3 flex-1 justify-end">
              {spec.preview && !Number.isNaN(num) && (
                <p className="text-xs font-medium text-brand-teal">
                  {spec.preview(num, t)}
                </p>
              )}

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type="number"
                    min={spec.min}
                    max={spec.max}
                    step={spec.step}
                    value={val}
                    onChange={(e) => setValues((prev) => ({ ...prev, [spec.key]: e.target.value }))}
                    onKeyDown={(e) => handleKeyDown(e, spec.key)}
                    className={isInvalid && val !== '' ? 'border-brand-red/50 focus:border-brand-red' : ''}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-brand-muted pointer-events-none">
                    {t(spec.suffix)}
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={isSaved ? 'ghost' : 'default'}
                  onClick={() => handleSave(spec.key)}
                  disabled={isSaving || isInvalid || !isDirty}
                  className="shrink-0 min-w-[72px]"
                >
                  {isSaving ? (
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      <span>{t('Guardando')}</span>
                    </span>
                  ) : isSaved ? (
                    <span className="flex items-center gap-1.5 text-brand-green">
                      <CheckCircle2 size={13} />
                      <span>{t('Guardado')}</span>
                    </span>
                  ) : (
                    t('Guardar')
                  )}
                </Button>
              </div>

              {isInvalid && val !== '' && (
                <p className="text-xs text-brand-red">
                  {t('Valor entre {min} y {max}', { min: spec.min, max: spec.max })}</p>
              )}

              <p className="text-xs text-brand-muted">
                {t('Rango: {min}–{max} {unidad}', { min: spec.min, max: spec.max, unidad: t(spec.suffix) })}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
