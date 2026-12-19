'use client'

import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export const Drawer = Dialog.Root
export const DrawerTrigger = Dialog.Trigger
export const DrawerClose = Dialog.Close

export function DrawerContent({
  className,
  children,
  side = 'right',
  ...props
}: React.ComponentPropsWithoutRef<typeof Dialog.Content> & {
  side?: 'right' | 'bottom'
}) {
  // On mobile (<768px) the drawer becomes a bottom sheet automatically
  // because we use sm: prefixes for the right-aligned variant.
  return (
    <Dialog.Portal>
      <Dialog.Overlay
        className={cn(
          'fixed inset-0 z-50 bg-black/40 backdrop-blur-sm',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 duration-200',
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150',
        )}
      />
      <Dialog.Content
        className={cn(
          'fixed z-50 bg-brand-surface text-brand-text border-brand-border shadow-2xl flex flex-col overflow-hidden',
          'data-[state=open]:animate-in data-[state=open]:duration-300',
          'data-[state=closed]:animate-out data-[state=closed]:duration-200',
          'focus:outline-none',
          side === 'right'
            ? // Bottom sheet on mobile, right drawer ≥ md
              [
                'inset-x-0 bottom-0 max-h-[92vh] rounded-t-2xl border-t',
                'data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom',
                'md:inset-y-0 md:right-0 md:bottom-auto md:left-auto md:h-full md:max-h-none md:w-[min(560px,100vw)] md:rounded-none md:rounded-l-2xl md:border-l md:border-t-0',
                'md:data-[state=open]:slide-in-from-right md:data-[state=closed]:slide-out-to-right',
              ].join(' ')
            : 'inset-x-0 bottom-0 max-h-[92vh] rounded-t-2xl border-t data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom',
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  )
}

export function DrawerHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 px-5 py-4 border-b border-brand-border',
        className,
      )}
      {...props}
    />
  )
}

export function DrawerTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof Dialog.Title>) {
  return (
    <Dialog.Title
      className={cn(
        'font-titulos text-lg font-semibold text-brand-text',
        className,
      )}
      {...props}
    />
  )
}

export function DrawerDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof Dialog.Description>) {
  return (
    <Dialog.Description
      className={cn('text-sm text-brand-muted', className)}
      {...props}
    />
  )
}

export function DrawerBody({
  className,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4', className)}
      style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y', ...style }}
      {...props}
    />
  )
}

export function DrawerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center justify-end gap-2 px-5 py-4 border-t border-brand-border',
        className,
      )}
      {...props}
    />
  )
}
