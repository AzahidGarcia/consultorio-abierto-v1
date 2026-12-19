// Lee la apariencia guardada en Panel → Apariencia (tabla system_config, llave "apariencia").
// Solo corre en el servidor. Usa la llave pública (anon): la migración 049 deja
// leer esta única llave a cualquiera, porque son solo colores y fuentes.
//
// La respuesta se guarda 10 segundos: un cambio en el panel se ve en el sitio
// a lo mucho 10 segundos después, sin consultar la base en cada visita.
// Si la base no responde, se usa el tema por defecto: el sitio nunca se cae por esto.
import { createClient } from '@supabase/supabase-js'
import { normalizarApariencia, type Apariencia } from '@/config/apariencia'

export const LLAVE_APARIENCIA = 'apariencia'

export async function leerApariencia(): Promise<Apariencia> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const llave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !llave) return normalizarApariencia(null)
  try {
    const db = createClient(url, llave, {
      auth: { persistSession: false },
      global: { fetch: (entrada, opciones) => fetch(entrada, { ...opciones, next: { revalidate: 10 } }) },
    })
    const { data } = await db.from('system_config').select('value').eq('key', LLAVE_APARIENCIA).maybeSingle()
    return normalizarApariencia(data?.value)
  } catch {
    return normalizarApariencia(null)
  }
}
