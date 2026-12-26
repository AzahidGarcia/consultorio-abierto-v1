'use client'

import * as React from 'react'
import * as RSelect from '@radix-ui/react-select'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/idiomas/cliente'

export const Select = RSelect.Root
export const SelectGroup = RSelect.Group
export const SelectValue = RSelect.Value

interface SelectFieldProps {
  label?: string
  error?: string | null
  helper?: string
  placeholder?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  options: { value: string; label: string }[]
  disabled?: boolean
  className?: string
  name?: string
}

// Radix Select rejects value="" — use this sentinel for options that represent "no selection"
const NONE = '__none__'

export function SelectField({
  label,
  error,
  helper,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  options,
  disabled,
  className,
  name,
}: SelectFieldProps) {
  const { t } = useT()
  const id = React.useId()
  // Map '' → undefined so Radix shows the placeholder; map sentinel back to '' on change
  const radixValue = value !== '' ? value : undefined
  const handleChange = (v: string) => onValueChange?.(v === NONE ? '' : v)
  return (
    <div className={cn('flex flex-col gap-1.5 w-full', className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-brand-text">
          {label}
        </label>
      )}
      <Select
        value={radixValue}
        defaultValue={defaultValue}
        onValueChange={handleChange}
        disabled={disabled}
        name={name}
      >
        <SelectTrigger id={id} error={!!error}>
          <SelectValue placeholder={placeholder ?? t('Selecciona…')} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value || NONE} value={opt.value || NONE}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? (
        <p className="text-xs text-brand-red">{error}</p>
      ) : helper ? (
        <p className="text-xs text-brand-muted">{helper}</p>
      ) : null}
    </div>
  )
}

export const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof RSelect.Trigger>,
  React.ComponentPropsWithoutRef<typeof RSelect.Trigger> & { error?: boolean }
>(({ className, children, error, ...props }, ref) => (
  <RSelect.Trigger
    ref={ref}
    className={cn(
      'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 text-sm text-brand-text',
      'focus:outline-none focus:border-brand-teal focus:ring-1 focus:ring-brand-teal',
      'data-[placeholder]:text-brand-muted',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      error && 'border-brand-red',
      className,
    )}
    {...props}
  >
    {children}
    <RSelect.Icon className="text-brand-muted">
      <ChevronDownIcon />
    </RSelect.Icon>
  </RSelect.Trigger>
))
SelectTrigger.displayName = 'SelectTrigger'

export const SelectContent = React.forwardRef<
  React.ComponentRef<typeof RSelect.Content>,
  React.ComponentPropsWithoutRef<typeof RSelect.Content>
>(({ className, children, position = 'popper', ...props }, ref) => (
  <RSelect.Portal>
    <RSelect.Content
      ref={ref}
      position={position}
      sideOffset={4}
      className={cn(
        'z-[200] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-brand-border bg-brand-surface text-brand-text shadow-xl',
        'data-[state=open]:brand-fade-in',
        className,
      )}
      {...props}
    >
      <RSelect.Viewport
        className="p-1 max-h-72 overflow-y-auto overscroll-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {children}
      </RSelect.Viewport>
    </RSelect.Content>
  </RSelect.Portal>
))
SelectContent.displayName = 'SelectContent'

export const SelectItem = React.forwardRef<
  React.ComponentRef<typeof RSelect.Item>,
  React.ComponentPropsWithoutRef<typeof RSelect.Item>
>(({ className, children, ...props }, ref) => (
  <RSelect.Item
    ref={ref}
    className={cn(
      'flex w-full cursor-pointer select-none items-center rounded-md px-2 py-1.5 text-sm outline-none',
      'data-[highlighted]:bg-brand-surface-2 data-[highlighted]:text-brand-teal',
      'data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed',
      className,
    )}
    {...props}
  >
    <RSelect.ItemText>{children}</RSelect.ItemText>
  </RSelect.Item>
))
SelectItem.displayName = 'SelectItem'

function ChevronDownIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
