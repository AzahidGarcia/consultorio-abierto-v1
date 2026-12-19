import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/layout/header'
import { normalizarApariencia } from '@/config/apariencia'
import { LLAVE_APARIENCIA } from '@/lib/apariencia'
import { EditorApariencia } from '@/components/apariencia/editor-apariencia'

export const metadata: Metadata = { title: 'Apariencia' }
export const dynamic = 'force-dynamic'

export default async function AparienciaPage() {
  await requireRole(['superadmin'])
  const supabase = await createServerClient()
  // Se lee directo (sin la copia de 10 s) para editar siempre lo último guardado
  const { data } = await supabase.from('system_config').select('value').eq('key', LLAVE_APARIENCIA).maybeSingle()

  return (
    <div>
      <PageHeader
        title="Apariencia"
        description="Elige colores, fuentes y el orden de las secciones de inicio. Ves el resultado antes de guardar."
      />
      <EditorApariencia inicial={normalizarApariencia(data?.value)} />
    </div>
  )
}
