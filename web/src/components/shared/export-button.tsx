'use client'

import * as React from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'

interface Props {
  entity: 'patients' | 'therapists' | 'payments' | 'sessions' | 'calendar'
  label?: string
}

export function ExportButton({ entity, label }: Props) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)

  const handleExport = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/export?entity=${entity}`)
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo exportar.'))
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const cd = res.headers.get('Content-Disposition') || ''
      const match = cd.match(/filename="?([^"]+)"?/)
      a.href = url
      a.download = match?.[1] || `${entity}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error(t('Error al exportar.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={loading}
      leftIcon={loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
    >
      {loading ? t('Exportando…') : label ?? t('Exportar CSV')}
    </Button>
  )
}
