'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { marca } from '@/lib/idiomas/nucleo'

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string | null
  helper?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { className, label, error, helper, leftIcon, rightIcon, id, ...props },
    ref,
  ) => {
    const generatedId = React.useId()
    const inputId = id || generatedId
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-brand-text"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            id={inputId}
            ref={ref}
            aria-invalid={!!error}
            // Los lectores de pantalla leen el error o la ayuda junto al campo
            aria-describedby={error || helper ? `${inputId}-desc` : undefined}
            className={cn(
              'w-full h-10 rounded-lg bg-brand-surface border border-brand-border px-3 text-sm text-brand-text placeholder:text-brand-muted',
              'transition-colors duration-150',
              'focus:outline-none focus:border-brand-teal focus:ring-1 focus:ring-brand-teal',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              error && 'border-brand-red focus:border-brand-red focus:ring-brand-red',
              className,
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted">
              {rightIcon}
            </span>
          )}
        </div>
        {error ? (
          <p id={`${inputId}-desc`} role="alert" className="text-xs text-brand-red">{error}</p>
        ) : helper ? (
          <p id={`${inputId}-desc`} className="text-xs text-brand-muted">{helper}</p>
        ) : null}
      </div>
    )
  },
)
Input.displayName = marca('Input')

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string | null
  helper?: string
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helper, id, ...props }, ref) => {
    const generatedId = React.useId()
    const inputId = id || generatedId
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-brand-text"
          >
            {label}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          aria-invalid={!!error}
          className={cn(
            'w-full rounded-lg bg-brand-surface border border-brand-border px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted resize-y min-h-[88px]',
            'transition-colors duration-150',
            'focus:outline-none focus:border-brand-teal focus:ring-1 focus:ring-brand-teal',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-brand-red focus:border-brand-red focus:ring-brand-red',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-brand-red">{error}</p>
        ) : helper ? (
          <p className="text-xs text-brand-muted">{helper}</p>
        ) : null}
      </div>
    )
  },
)
Textarea.displayName = marca('Textarea')
