'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '@/lib/idiomas/cliente'

interface ScrollRevealProps {
  children: ReactNode
  delay?: number
  className?: string
  direction?: 'up' | 'left' | 'right' | 'none'
  distance?: number
}

const INITIAL_TRANSFORMS: Record<NonNullable<ScrollRevealProps['direction']>, string> = {
  up:    'translateY(22px)',
  left:  'translateX(-22px)',
  right: 'translateX(22px)',
  none:  'none',
}

export function ScrollReveal({
  children,
  delay = 0,
  className,
  direction = 'up',
  distance,
}: ScrollRevealProps) {
  const { t } = useT()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const initTransform = distance
      ? direction === 'left'
        ? `translateX(-${distance}px)`
        : direction === 'right'
          ? `translateX(${distance}px)`
          : `translateY(${distance}px)`
      : INITIAL_TRANSFORMS[direction]

    el.style.opacity = '0'
    el.style.transform = initTransform
    el.style.transition = [
      t('opacity 550ms cubic-bezier(0.16, 1, 0.3, 1) {delay}ms', { delay }),
      t('transform 550ms cubic-bezier(0.16, 1, 0.3, 1) {delay}ms', { delay }),
    ].join(', ')

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.style.opacity = '1'
          el.style.transform = 'none'
          observer.disconnect()
        }
      },
      { threshold: 0.06, rootMargin: t('0px 0px -20px 0px') },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [delay, direction, distance])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
