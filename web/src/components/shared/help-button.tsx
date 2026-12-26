'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { HelpCircle, X } from 'lucide-react'
import { getHelpArticle } from '@/lib/help-content'
import { useT } from '@/lib/idiomas/cliente'

interface Props {
  role: 'superadmin' | 'readonly' | 'admin'
}

export function HelpButton({ role }: Props) {
  const { t } = useT()
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  const article = getHelpArticle(pathname, role)
  if (!article) return null

  return (
    <>
      <button
        type="button"
        aria-label={t('Ayuda')}
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-40 flex items-center justify-center w-10 h-10 rounded-full bg-brand-surface border border-brand-border shadow-lg text-brand-muted hover:text-brand-teal hover:border-brand-teal/40 transition-colors md:bottom-8 md:right-8"
      >
        <HelpCircle size={20} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(article.title)}
          className="fixed inset-0 z-50 flex items-end justify-end p-4 md:p-8"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-brand-surface border border-brand-border rounded-2xl shadow-xl p-5 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-brand-teal">
                <HelpCircle size={16} />
                <h3 className="font-semibold text-sm">{t(article.title)}</h3>
              </div>
              <button
                type="button"
                aria-label={t('Cerrar ayuda')}
                onClick={() => setOpen(false)}
                className="text-brand-muted hover:text-brand-text transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-sm text-brand-muted leading-relaxed">
              {t(article.summary)}
            </p>

            {article.tips.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {article.tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-brand-muted">
                    <span className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-brand-teal/15 text-brand-teal flex items-center justify-center text-[9px] font-bold">
                      {i + 1}
                    </span>
                    {t(tip)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  )
}
