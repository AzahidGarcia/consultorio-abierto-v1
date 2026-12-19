'use client'

import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export const Modal = Dialog.Root
export const ModalTrigger = Dialog.Trigger
export const ModalClose = Dialog.Close
export const ModalPortal = Dialog.Portal

export function ModalContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof Dialog.Content>) {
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
          'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2',
          'w-[calc(100vw-2rem)] max-w-lg max-h-[90dvh]',
          'flex flex-col overflow-hidden',
          'rounded-xl border border-brand-border bg-brand-surface text-brand-text',
          'shadow-[0_24px_64px_color-mix(in_srgb,var(--brand-text)_18%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_8%,transparent)]',
          'data-[state=open]:modal-content-enter data-[state=closed]:modal-content-exit',
          'focus:outline-none',
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  )
}

export function ModalHeader({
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

export function ModalTitle({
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

export function ModalDescription({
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

export function ModalBody({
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

export function ModalFooter({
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
