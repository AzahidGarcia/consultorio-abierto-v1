import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { ConfigClient } from './config-client'

export const metadata: Metadata = { title: 'Configuración del sistema' }
export const dynamic = 'force-dynamic'

export default async function ConfiguracionPage() {
  await requireRole(['superadmin'])
  const supabase = await createServerClient()
  const { data } = await supabase
    .from('system_config')
    .select('key, value, label, description, updated_at')
    .neq('key', 'apariencia') // la apariencia tiene su propia pantalla (Panel → Apariencia)
    .order('key')

  type ConfigRow = {
    key: string
    value: number
    label: string
    description: string | null
    updated_at: string | null
  }

  return (
    <div>
      <PageHeader
        title="Configuración del sistema"
        description="Ajusta las reglas de negocio del sistema. Los cambios tienen efecto inmediato en nuevos registros."
      />
      <ConfigClient initialConfig={(data || []) as ConfigRow[]} />
    </div>
  )
}
