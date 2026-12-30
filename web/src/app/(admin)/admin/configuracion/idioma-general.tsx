'use client'

// Tarjeta "Idioma general de la plataforma" de Configuración. Es el idioma de
// quien no ha elegido uno y el de los mensajes que se preparan para otras
// personas. Se guarda en system_config (llave idioma_general) por
// PUT /api/system-config; elegir "El de la instalación" borra la llave y
// vuelve a mandar la variable IDIOMA_POR_DEFECTO.

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Languages } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { IDIOMAS } from '@/lib/idiomas/nucleo'

export function IdiomaGeneral({ inicial, instalacion }: {
  /** Idioma guardado; '' = no hay (se usa el de la instalación). */
  inicial: string
  /** Código del idioma de la instalación (IDIOMA_POR_DEFECTO o es-MX). */
  instalacion: string
}) {
  const { t } = useT()
  const router = useRouter()
  const [guardado, setGuardado] = React.useState(inicial)
  const [valor, setValor] = React.useState(inicial)
  const [guardando, setGuardando] = React.useState(false)

  // Cada idioma con su nombre en su propio idioma, como el selector
  const opciones = [
    { value: '', label: t('El de la instalación ({codigo})', { codigo: instalacion }) },
    ...Object.entries(IDIOMAS).map(([id, nombre]) => ({ value: id, label: nombre })),
  ]

  const guardar = async () => {
    setGuardando(true)
    try {
      const res = await fetch('/api/system-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idioma: valor || null }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || t('Error al guardar.'))
        return
      }
      setGuardado(valor)
      toast.success(t('Configuración guardada.'))
      // Quien no eligió idioma (quizá tú) lo ve en la siguiente página
      router.refresh()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-brand-text">
          <span className="p-1.5 rounded-lg bg-brand-teal/10 text-brand-teal">
            <Languages size={14} />
          </span>
          {t('Idioma general de la plataforma')}
        </CardTitle>
        <p className="text-xs text-brand-muted leading-snug mt-1">
          {t('Es el idioma de quien no ha elegido uno y el de los mensajes que se preparan para otras personas. Cada quien puede cambiar el suyo con el selector de idioma.')}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SelectField
          label={t('Idioma')}
          value={valor}
          onValueChange={setValor}
          options={opciones}
          className="sm:max-w-xs"
        />
        <Button
          size="sm"
          onClick={guardar}
          loading={guardando}
          disabled={guardando || valor === guardado}
          className="shrink-0 min-w-[72px]"
        >
          {t('Guardar')}
        </Button>
      </CardContent>
    </Card>
  )
}
