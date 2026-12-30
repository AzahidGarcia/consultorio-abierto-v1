'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/idiomas/cliente'

export function Table({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-brand-border">
      <table
        className={cn(
          'w-full caption-bottom text-sm text-brand-text',
          className,
        )}
        {...props}
      />
    </div>
  )
}

export function TableHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn('bg-brand-surface-2 text-brand-muted', className)}
      {...props}
    />
  )
}

export function TableBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody
      className={cn('divide-y divide-brand-border bg-brand-surface', className)}
      {...props}
    />
  )
}

export function TableFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tfoot
      className={cn(
        'bg-brand-surface-2 border-t border-brand-border font-medium',
        className,
      )}
      {...props}
    />
  )
}

export function TableRow({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        'transition-all duration-150 hover:bg-brand-surface-2 data-[state=selected]:bg-brand-surface-2',
        'cursor-default',
        className,
      )}
      {...props}
    />
  )
}

export function TableHead({
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        'h-10 px-3 text-left align-middle text-xs font-medium uppercase tracking-wide text-brand-muted',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn('px-3 py-3 align-middle text-sm', className)}
      {...props}
    />
  )
}

export function TableCaption({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableCaptionElement>) {
  return (
    <caption
      className={cn('mt-3 text-xs text-brand-muted', className)}
      {...props}
    />
  )
}

export function TableEmpty({
  message,
  colSpan = 1,
}: {
  message?: string
  colSpan?: number
}) {
  const { t } = useT()
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-3 py-12 text-center text-sm text-brand-muted"
      >
        {message ?? t('Sin resultados.')}
      </td>
    </tr>
  )
}
