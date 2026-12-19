'use client'

import * as React from 'react'
import * as RAvatar from '@radix-ui/react-avatar'
import { cn, initials } from '@/lib/utils'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-lg',
}

export interface AvatarProps {
  src?: string | null
  alt?: string
  name?: string | null
  size?: AvatarSize
  className?: string
}

const palette = [
  'bg-brand-teal/20 text-brand-teal',
  'bg-brand-purple/20 text-brand-purple',
  'bg-brand-orange/20 text-brand-orange',
  'bg-brand-blue/20 text-brand-blue',
  'bg-brand-green/20 text-brand-green',
  'bg-brand-yellow/20 text-brand-yellow',
  'bg-brand-red/20 text-brand-red',
]

function pickColor(seed: string) {
  let total = 0
  for (let i = 0; i < seed.length; i++) total += seed.charCodeAt(i)
  return palette[total % palette.length]
}

export function Avatar({
  src,
  alt,
  name,
  size = 'md',
  className,
}: AvatarProps) {
  const display = name || alt || ''
  const initialText = initials(display)
  const colorClass = pickColor(display || 'na')
  return (
    <RAvatar.Root
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-titulos font-semibold',
        sizeClasses[size],
        className,
      )}
    >
      {src ? (
        <RAvatar.Image
          src={src}
          alt={alt || display}
          className="h-full w-full object-cover"
        />
      ) : null}
      <RAvatar.Fallback
        className={cn(
          'flex h-full w-full items-center justify-center uppercase',
          colorClass,
        )}
        delayMs={src ? 300 : 0}
      >
        {initialText}
      </RAvatar.Fallback>
    </RAvatar.Root>
  )
}
