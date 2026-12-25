'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { marca } from '@/lib/idiomas/nucleo'

export type ButtonVariant =
  | 'default'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'subtle'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  fullWidth?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    'bg-brand-teal text-brand-bg hover:bg-brand-teal/90 active:bg-brand-teal/80 disabled:bg-brand-teal/40',
  outline:
    'border border-brand-border bg-transparent text-brand-text hover:bg-brand-surface-2 active:bg-brand-surface disabled:opacity-50',
  ghost:
    'bg-transparent text-brand-text hover:bg-brand-surface-2 active:bg-brand-surface disabled:opacity-50',
  danger:
    'bg-brand-red text-white hover:bg-brand-red/90 active:bg-brand-red/80 disabled:bg-brand-red/40',
  success:
    'bg-brand-green text-brand-bg hover:bg-brand-green/90 active:bg-brand-green/80 disabled:bg-brand-green/40',
  subtle:
    'bg-brand-surface-2 text-brand-text hover:bg-brand-surface border border-brand-border disabled:opacity-50',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10 p-0',
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 cursor-pointer',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg',
          'disabled:cursor-not-allowed active:scale-[0.97] active:transition-none',
          'select-none whitespace-nowrap',
          variantClasses[variant],
          sizeClasses[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading ? (
          <Spinner />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    )
  },
)
Button.displayName = marca('Button')

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
