import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { CuentaClient } from './cuenta-client'

export const metadata: Metadata = { title: 'Mi cuenta' }
export const dynamic = 'force-dynamic'

export default async function CuentaPage() {
  await requireRole(['admin'])
  return (
    <div>
      <PageHeader title="Mi cuenta" description="Gestiona tu contraseña de acceso." />
      <CuentaClient />
    </div>
  )
}
