'use client'

import * as React from 'react'
import * as RTooltip from '@radix-ui/react-tooltip'
import { HelpCircle } from 'lucide-react'
import { GLOSSARY } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import type { Texto } from '@/lib/idiomas/nucleo'

interface GlossaryItem {
  term: Texto
  definition: Texto
}

interface HelpTooltipProps {
  items: GlossaryItem[]
  title?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}

export function HelpTooltip({ items, title, side = 'top' }: HelpTooltipProps) {
  const { t } = useT()
  return (
    <RTooltip.Provider delayDuration={300}>
      <RTooltip.Root>
        <RTooltip.Trigger asChild>
          <button
            type="button"
            aria-label={t('Ayuda')}
            className="inline-flex items-center justify-center rounded-full text-brand-muted hover:text-brand-teal transition-colors focus:outline-none focus:ring-1 focus:ring-brand-teal"
          >
            <HelpCircle size={14} />
          </button>
        </RTooltip.Trigger>
        <RTooltip.Portal>
          <RTooltip.Content
            side={side}
            sideOffset={6}
            className="z-50 max-w-[280px] rounded-xl border border-brand-border bg-brand-surface p-3 shadow-xl text-xs"
          >
            {title && (
              <p className="font-semibold text-brand-text mb-2 text-[11px] uppercase tracking-wide">
                {title}
              </p>
            )}
            <ul className="space-y-1.5">
              {items.map((item) => (
                <li key={t(item.term)} className="leading-relaxed">
                  <span className="font-medium text-brand-text">{t(item.term)}:</span>{' '}
                  <span className="text-brand-muted">{t(item.definition)}</span>
                </li>
              ))}
            </ul>
            <RTooltip.Arrow className="fill-brand-border" />
          </RTooltip.Content>
        </RTooltip.Portal>
      </RTooltip.Root>
    </RTooltip.Provider>
  )
}

// Pre-built glossaries — sourced from labels.ts so terms stay in sync with status badges.
export const PATIENT_STATUS_HELP: GlossaryItem[] = GLOSSARY.patientStatus
export const SESSION_STATUS_HELP: GlossaryItem[] = GLOSSARY.sessionStatus
export const APPROVAL_STATUS_HELP: GlossaryItem[] = GLOSSARY.approvalStatus
export const APPROVAL_TYPE_HELP: GlossaryItem[] = GLOSSARY.approvalType
export const ROOMS_HELP: GlossaryItem[] = GLOSSARY.rooms
export const PAYMENT_STATUS_HELP: GlossaryItem[] = GLOSSARY.paymentStatus
