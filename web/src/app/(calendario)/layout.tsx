'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/layout/logo'
import { createBrowserClient } from '@/lib/supabase/browser'
import { useT } from '@/lib/idiomas/cliente'
import { SelectorIdioma } from '@/components/shared/selector-idioma'

export default function CalendarioLayout({ children }: { children: React.ReactNode }) {
  const { t } = useT()
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col">
      <header
        className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-brand-surface"
        style={{ borderBottom: '1px solid var(--brand-border)', boxShadow: '0 1px 0 color-mix(in srgb, var(--brand-teal) 7%, transparent)' }}
      >
        <Logo size="sm" />
        <div className="flex items-center gap-3">
        <SelectorIdioma />
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-text transition-colors"
        >
          <LogOut size={15} />
          {t('Salir')}
        </button>
        </div>
      </header>
      <main className="flex-1 px-4 py-6 md:px-8 md:py-8 page-enter">
        {children}
      </main>
    </div>
  )
}
