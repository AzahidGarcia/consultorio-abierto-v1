'use client'

/**
 * Traductor para componentes de cliente:  const { t, tn, formatDate } = useT()
 * El idioma lo decide el servidor (servidor.ts) y llega por ProveedorIdioma,
 * que está en app/layout.tsx.
 */
import * as React from 'react'
import { cargarIdioma, type Idiomas } from './catalogos'
import type { Idioma } from './nucleo'

const Contexto = React.createContext<{ actual: Idiomas; instalacion: Idioma } | null>(null)

export function ProveedorIdioma({ idioma, instalacion, children }: {
  idioma: Idioma
  /**
   * Idioma general de la plataforma (Configuración o, si no hay,
   * IDIOMA_POR_DEFECTO): el de los mensajes que se preparan para otra persona.
   */
  instalacion: Idioma
  children: React.ReactNode
}) {
  // use() espera a que baje el catálogo; mientras tanto se ve el HTML del servidor
  const actual = React.use(cargarIdioma(idioma))
  const valor = React.useMemo(() => ({ actual, instalacion }), [actual, instalacion])
  return <Contexto value={valor}>{children}</Contexto>
}

function useContexto() {
  const valor = React.use(Contexto)
  if (!valor) throw new Error('useT() necesita <ProveedorIdioma> (app/layout.tsx)')
  return valor
}

export function useT(): Idiomas {
  return useContexto().actual
}

/** Como useT(), pero en el idioma general de la plataforma: para textos que va a leer otra persona. */
export function useTInstalacion(): Idiomas {
  return React.use(cargarIdioma(useContexto().instalacion))
}
