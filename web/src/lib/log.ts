/**
 * Ayudas para escribir en los logs del servidor sin filtrar datos personales.
 *
 * Los errores de Postgres que devuelve Supabase traen un campo `details` que,
 * en violaciones de restricciones, incluye la fila completa
 * ("Failing row contains (...)"): nombre, teléfono, motivo de consulta…
 * Los logs de Vercel no son lugar para eso, así que solo se registran el
 * código, el mensaje y la pista.
 */
export function safeDbError(error: unknown): { code?: string; message?: string; hint?: string } {
  if (!error || typeof error !== 'object') return { message: String(error) }
  const e = error as { code?: unknown; message?: unknown; hint?: unknown }
  return {
    code: typeof e.code === 'string' ? e.code : undefined,
    message: typeof e.message === 'string' ? e.message : undefined,
    hint: typeof e.hint === 'string' ? e.hint : undefined,
  }
}
