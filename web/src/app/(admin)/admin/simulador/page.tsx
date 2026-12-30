import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { SimuladorClient } from './simulador-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Simulador del Bot') }
}
export const dynamic = 'force-dynamic'

export default async function SimuladorPage() {
  const { t } = await getT()
  await requireRole(['superadmin'])
  return (
    <div>
      <PageHeader
        title={t('Simulador del Bot')}
        description={t('Envía mensajes simulados al bot de WhatsApp para probar flujos.')}
      />
      <SimuladorClient
        botUrl={process.env.NEXT_PUBLIC_BOT_URL || ''}
        defaultPhone="+525500000000"
      />
    </div>
  )
}
