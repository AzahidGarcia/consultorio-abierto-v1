import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { SimuladorClient } from './simulador-client'

export const metadata: Metadata = { title: 'Simulador del Bot' }
export const dynamic = 'force-dynamic'

export default async function SimuladorPage() {
  await requireRole(['superadmin'])
  return (
    <div>
      <PageHeader
        title="Simulador del Bot"
        description="Envía mensajes simulados al bot de WhatsApp para probar flujos."
      />
      <SimuladorClient
        botUrl={process.env.NEXT_PUBLIC_BOT_URL || ''}
        defaultPhone="+525500000000"
      />
    </div>
  )
}
