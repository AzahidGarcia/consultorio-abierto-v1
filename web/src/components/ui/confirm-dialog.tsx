'use client'

import * as React from 'react'
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
} from './modal'
import { Button } from './button'
import { useT } from '@/lib/idiomas/cliente'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  message: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'default'
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = t('Confirmar'),
  cancelLabel = t('Cancelar'),
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useT()
  const handleCancel = () => {
    onCancel?.()
    onOpenChange(false)
  }
  const handleConfirm = async () => {
    await onConfirm()
  }
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
          {typeof message === 'string' ? (
            <ModalDescription>{message}</ModalDescription>
          ) : null}
        </ModalHeader>
        {typeof message !== 'string' ? <ModalBody>{message}</ModalBody> : null}
        <ModalFooter>
          <Button variant="ghost" onClick={handleCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={
              variant === 'danger'
                ? 'danger'
                : variant === 'warning'
                  ? 'default'
                  : 'default'
            }
            loading={loading}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
