'use client'

import { Toaster as HotToaster, toast as hotToast } from 'react-hot-toast'
import { useT } from '@/lib/idiomas/cliente'

export function Toaster() {
  const { t } = useT()
  return (
    <HotToaster
      position={t('top-right')}
      gutter={8}
      toastOptions={{
        duration: 4000,
        style: {
          background: 'var(--brand-surface)',
          color: 'var(--brand-text)',
          border: '1px solid var(--brand-border)',
          borderRadius: 'var(--radio)',
          padding: t('12px 16px'),
          fontSize: '14px',
          fontFamily: 'var(--fuente-texto), system-ui, sans-serif',
          maxWidth: '420px',
        },
        success: {
          iconTheme: {
            primary: 'var(--brand-green)',
            secondary: 'var(--brand-bg)',
          },
        },
        error: {
          iconTheme: {
            primary: 'var(--brand-red)',
            secondary: 'var(--brand-bg)',
          },
        },
        loading: {
          iconTheme: {
            primary: 'var(--brand-teal)',
            secondary: 'var(--brand-bg)',
          },
        },
      }}
    />
  )
}

export const toast = hotToast
