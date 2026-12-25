/**
 * Frase con enlaces, negritas o íconos dentro. La frase se traduce completa y
 * cada idioma acomoda las marcas donde le toque:
 *   <Trans texto={t('Lee el <1>aviso</1> antes.')} partes={[<Link href="/aviso" />]} />
 * <1>…</1> envuelve su contenido con partes[0]; <2/> pone partes[1] tal cual.
 * Funciona igual en el servidor y en el navegador.
 */
import { cloneElement, Fragment, type ReactElement, type ReactNode } from 'react'

export function Trans({ texto, partes }: { texto: string; partes: ReactElement<{ children?: ReactNode }>[] }) {
  const salida: ReactNode[] = []
  let desde = 0
  for (const marca of texto.matchAll(/<(\d+)\/>|<(\d+)>([\s\S]*?)<\/\2>/g)) {
    salida.push(texto.slice(desde, marca.index))
    const parte = partes[Number(marca[1] ?? marca[2]) - 1]
    if (marca[1]) salida.push(parte)
    else salida.push(parte ? cloneElement(parte, undefined, marca[3]) : marca[3])
    desde = marca.index + marca[0].length
  }
  salida.push(texto.slice(desde))
  return salida.map((trozo, i) => <Fragment key={i}>{trozo}</Fragment>)
}
