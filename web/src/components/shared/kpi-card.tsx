import * as React from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { marca } from '@/lib/idiomas/nucleo'

export interface KPICardProps {
  label: string
  value: React.ReactNode
  sublabel?: React.ReactNode
  icon?: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  trend?: { value: string; direction: 'up' | 'down' | 'flat' }
}

const variantClasses: Record<NonNullable<KPICardProps['variant']>, string> = {
  default: 'text-brand-teal',
  success: 'text-brand-green',
  warning: marca('text-brand-yellow'),
  danger: 'text-brand-red',
  info: 'text-brand-blue',
}

const iconBgClasses: Record<NonNullable<KPICardProps['variant']>, string> = {
  default: 'bg-brand-teal/10 text-brand-teal border border-brand-teal/20',
  success: 'bg-brand-green/10 text-brand-green border border-brand-green/20',
  warning: marca('bg-brand-yellow/10 text-brand-yellow border border-brand-yellow/20'),
  danger: 'bg-brand-red/10 text-brand-red border border-brand-red/20',
  info: 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20',
}

const accentBarClasses: Record<NonNullable<KPICardProps['variant']>, string> = {
  default: 'bg-brand-teal',
  success: 'bg-brand-green',
  warning: marca('bg-brand-yellow'),
  danger: 'bg-brand-red',
  info: 'bg-brand-blue',
}

export function KPICard({
  label,
  value,
  sublabel,
  icon,
  variant = 'default',
  trend,
}: KPICardProps) {
  return (
    <Card className="card-lift card-glow-hover overflow-hidden group border border-brand-border">
      <div className={cn('h-0.5 w-full transition-all duration-300 group-hover:h-1', accentBarClasses[variant])} aria-hidden />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-brand-muted">
              {label}
            </p>
            <p className={cn('mt-2 font-titulos text-3xl font-bold kpi-value', variantClasses[variant])}>
              {value}
            </p>
            {sublabel && (
              <p className="mt-1 text-xs text-brand-muted">{sublabel}</p>
            )}
          </div>
          {icon && (
            <div className={cn('rounded-xl p-2.5 shrink-0 transition-transform duration-200 group-hover:scale-110', iconBgClasses[variant])}>
              {icon}
            </div>
          )}
        </div>
        {trend && (
          <p
            className={cn(
              'mt-3 text-xs',
              trend.direction === 'up'
                ? 'text-brand-green'
                : trend.direction === 'down'
                  ? 'text-brand-red'
                  : 'text-brand-muted',
            )}
          >
            {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'}{' '}
            {trend.value}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
