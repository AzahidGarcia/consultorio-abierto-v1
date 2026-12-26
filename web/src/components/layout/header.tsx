'use client'

import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/idiomas/cliente'

interface Crumb {
  label: string
  href?: string
}

interface PageHeaderProps {
  title: string
  description?: string
  crumbs?: Crumb[]
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  crumbs,
  actions,
  className,
}: PageHeaderProps) {
  const { t } = useT()
  return (
    <header
      className={cn(
        'flex flex-col gap-3 pb-5 mb-6',
        className,
      )}
    >
      {crumbs && crumbs.length > 0 && (
        <nav className="text-xs text-brand-muted" aria-label={t('Breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-1">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                {c.href ? (
                  <Link
                    href={c.href}
                    className="hover:text-brand-teal transition-colors"
                  >
                    {c.label}
                  </Link>
                ) : (
                  <span>{c.label}</span>
                )}
                {i < crumbs.length - 1 && (
                  <span className="text-brand-border">/</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-titulos text-2xl md:text-3xl font-bold text-brand-text">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-brand-muted mt-1 max-w-prose">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      <div
        aria-hidden
        className="h-px mt-3"
        style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--brand-teal) 45%, transparent) 0%, color-mix(in srgb, var(--brand-teal) 12%, transparent) 40%, var(--brand-border) 100%)' }}
      />
    </header>
  )
}
