import { requireRole } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/layout/admin-sidebar'
import { HelpButton } from '@/components/shared/help-button'
import { AsistenteDelPanel } from '@/components/asistente/asistente-del-panel'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await requireRole(['superadmin', 'readonly'])

  const supabase = await createServerClient()

  const [{ count: pending }, { count: pendingPaymentsCount }, { count: pendingIntakesCount }] =
    await Promise.all([
      supabase
        .from('pending_approvals')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabase
        .from('payments')
        .select('id', { count: 'exact', head: true })
        .eq('receipt_verified', false)
        .eq('payment_method', 'transfer'),
      supabase
        .from('intake_submissions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
    ])

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-brand-bg">
      <AdminSidebar
        fullName={profile.full_name}
        role={profile.role === 'admin' ? 'readonly' : profile.role as 'superadmin' | 'readonly'}
        pendingApprovals={pending || 0}
        pendingPayments={pendingPaymentsCount || 0}
        pendingIntakes={pendingIntakesCount || 0}
      />
      <main className="flex-1 min-w-0 px-4 py-6 md:px-8 md:py-8 page-enter">
        {children}
        <HelpButton role={profile.role === 'admin' ? 'readonly' : profile.role as 'superadmin' | 'readonly'} />
        <AsistenteDelPanel rol={profile.role} />
      </main>
    </div>
  )
}
