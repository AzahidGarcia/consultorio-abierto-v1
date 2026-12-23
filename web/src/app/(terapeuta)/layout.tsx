import { requireRole } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { TerapeutaSidebar } from '@/components/layout/terapeuta-sidebar'
import { MobileNav } from '@/components/layout/mobile-nav'
import { HelpButton } from '@/components/shared/help-button'
import { AsistenteDelPanel } from '@/components/asistente/asistente-del-panel'

export const dynamic = 'force-dynamic'

export default async function TerapeutaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await requireRole(['admin'])

  const supabase = await createServerClient()
  const { count: pending } = profile.therapist_id
    ? await supabase
        .from('pending_approvals')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending')
        .eq('requested_by_user_id', profile.user_id)
    : { count: 0 }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-brand-bg">
      <TerapeutaSidebar
        fullName={profile.full_name}
        therapistId={profile.therapist_id}
        pendingRequests={pending || 0}
      />
      <main className="flex-1 min-w-0 px-4 py-6 md:px-8 md:py-8 pb-24 md:pb-8 page-enter">
        {children}
        <HelpButton role="admin" />
        {/* El botón del asistente queda arriba de la barra inferior del celular (MobileNav) */}
        <AsistenteDelPanel rol={profile.role} />
      </main>
      <MobileNav />
    </div>
  )
}
