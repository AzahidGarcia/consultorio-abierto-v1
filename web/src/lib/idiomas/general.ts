/**
 * Idioma general de la plataforma: el que elige coordinación en
 * Panel → Configuración (tabla system_config, llave "idioma_general").
 * Lo ve quien no ha elegido uno, y en él salen los mensajes que se preparan
 * para otras personas (getTInstalacion / useTInstalacion).
 *
 * Solo corre en el servidor. Usa la llave pública (anon): la migración 052
 * deja leer esta única llave sin sesión, porque el sitio público también la
 * necesita. Igual que lib/apariencia.ts, la respuesta se guarda 10 segundos:
 * un cambio en el panel se ve a lo mucho 10 segundos después, sin consultar
 * la base en cada página.
 *
 * Si no hay llave o la base no responde devuelve undefined, y se usa la
 * variable IDIOMA_POR_DEFECTO: una página nunca se cae por esto.
 */
import { createClient } from '@supabase/supabase-js'
import { esIdiomaGuardable, type IdiomaGuardable } from './nucleo'

export const LLAVE_IDIOMA_GENERAL = 'idioma_general'

export async function leerIdiomaGeneral(): Promise<IdiomaGuardable | undefined> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const llave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !llave) return undefined
  try {
    const db = createClient(url, llave, {
      auth: { persistSession: false },
      // Sin reintentos: se lee en cada página (getT). Si la base no responde
      // es mejor seguir de inmediato con IDIOMA_POR_DEFECTO que esperar
      // varios segundos a que supabase-js reintente.
      db: { retry: false },
      global: { fetch: (entrada, opciones) => fetch(entrada, { ...opciones, next: { revalidate: 10 } }) },
    })
    const { data } = await db.from('system_config').select('value').eq('key', LLAVE_IDIOMA_GENERAL).maybeSingle()
    // value es JSON: "en" llega ya como string. Cualquier otra cosa se ignora.
    return esIdiomaGuardable(data?.value) ? data.value : undefined
  } catch {
    return undefined
  }
}
