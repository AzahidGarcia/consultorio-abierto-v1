import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { UsersClient } from './users-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Usuarios') }
}
export const dynamic = 'force-dynamic'

interface UserRow {
  user_id: string
  full_name: string
  username: string
  email: string
  phone: string | null
  role: 'superadmin' | 'admin' | 'readonly'
  is_active: boolean
  idioma: string | null
  last_seen_at: string | null
}

export default async function UsuariosPage() {
  const { t } = await getT()
  await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('user_id, full_name, username, email, phone, role, is_active, idioma, last_seen_at')
    .order('full_name')

  const users: UserRow[] = (profiles || []).map((p) => ({
    user_id: p.user_id,
    full_name: p.full_name,
    username: p.username ?? '',
    email: p.email ?? '',
    phone: p.phone ?? null,
    role: p.role as 'superadmin' | 'admin' | 'readonly',
    is_active: p.is_active,
    idioma: p.idioma ?? null,
    last_seen_at: p.last_seen_at,
  }))

  return (
    <div>
      <PageHeader
        title={t('Usuarios')}
        description={t('Administración del personal con acceso al sistema.')}
      />
      <UsersClient initialUsers={users} />
    </div>
  )
}
