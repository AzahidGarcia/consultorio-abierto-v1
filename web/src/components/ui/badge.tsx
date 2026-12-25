import * as React from 'react'
import { cn } from '@/lib/utils'
import { marca } from '@/lib/idiomas/nucleo'

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'orange'
  | 'muted'
  | 'teal'

const variantClasses: Record<BadgeVariant, string> = {
  default:
    'bg-brand-surface-2 text-brand-text border border-brand-border',
  success: 'bg-brand-green/15 text-brand-green border border-brand-green/30',
  warning:
    marca('bg-brand-yellow/15 text-brand-yellow border border-brand-yellow/30'),
  danger: 'bg-brand-red/15 text-brand-red border border-brand-red/30',
  info: 'bg-brand-blue/15 text-brand-blue border border-brand-blue/30',
  purple:
    'bg-brand-purple/15 text-brand-purple border border-brand-purple/30',
  orange:
    'bg-brand-orange/15 text-brand-orange border border-brand-orange/30',
  teal: 'bg-brand-teal/15 text-brand-teal border border-brand-teal/30',
  muted:
    'bg-brand-surface text-brand-muted border border-brand-border',
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  dot?: boolean
}

export function Badge({
  className,
  variant = 'default',
  dot,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      )}
      {children}
    </span>
  )
}
