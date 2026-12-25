import Link from 'next/link'
import { cn } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import { marca } from '@/lib/idiomas/nucleo'

// Marca neutra: un cuadro con la inicial del nombre en el color de acento,
// más el nombre del sitio. Cambia sola con el tema (Panel → Apariencia) y con
// el nombre (src/config/site.ts). Si tienes un logotipo, cámbialo aquí por un <Image>.
const TAMANOS = {
  sm: { cuadro: 'h-7 w-7 text-sm', texto: marca('text-base') },
  md: { cuadro: 'h-8 w-8 text-base', texto: marca('text-lg') },
  lg: { cuadro: 'h-11 w-11 text-xl', texto: marca('text-2xl') },
}

export function Logo({
  href = '/',
  className,
  size = 'md',
}: {
  href?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const t = TAMANOS[size]
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 font-titulos font-semibold tracking-tight text-brand-text', t.texto, className)}
    >
      <LogoMark className={t.cuadro} />
      <span>{siteConfig.name}</span>
    </Link>
  )
}

/** Solo el cuadro con la inicial (para espacios chicos). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 text-base shrink-0 items-center justify-center rounded-tema bg-brand-teal font-titulos font-semibold text-brand-bg',
        className,
      )}
      aria-hidden
    >
      {siteConfig.name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
