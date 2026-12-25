import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { CuentaClient } from './cuenta-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Mi cuenta') }
}
export const dynamic = 'force-dynamic'

export default async function CuentaPage() {
  const { t } = await getT()
  await requireRole(['admin'])
  return (
    <div>
      <PageHeader title={t('Mi cuenta')} description={t('Gestiona tu contraseña de acceso.')} />
      <CuentaClient />
    </div>
  )
}
