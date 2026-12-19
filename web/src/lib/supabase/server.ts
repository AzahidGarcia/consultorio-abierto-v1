import { createServerClient as _createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * Server-side Supabase client (route handlers, server actions, server components).
 *
 * OJO con el comportamiento real de supabase-js: si hay una sesión en las
 * cookies, las consultas a la BD y a Storage se envían con el JWT DEL USUARIO
 * (rol `authenticated`), así que las políticas RLS SÍ aplican. Solo cuando no
 * hay sesión (p. ej. visitantes de páginas públicas) se usa la service role
 * key y RLS se omite. `auth.admin.*` siempre usa la service role key.
 * Para escrituras administrativas validadas en JS usa createAdminClient().
 *
 * IMPORTANT: never expose the result of any query made with this client to
 * the browser without re-validating the user's role in JS first.
 */
/**
 * URL del proyecto de Supabase para el servidor. SUPABASE_URL es opcional:
 * si no se define se usa NEXT_PUBLIC_SUPABASE_URL (es la misma URL), así
 * quien instala sin programar llena una variable menos.
 */
function urlSupabase(): string {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!
}

export async function createServerClient() {
  const cookieStore = await cookies()
  return _createServerClient(
    urlSupabase(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Called from a Server Component — cookies can only be set from
            // route handlers or server actions. The auth refresh will be
            // performed by the proxy on the next request.
          }
        },
      },
    },
  )
}

/**
 * Cookieless service-role client. No user session is injected, so PostgREST
 * receives the service-role JWT → service_role PostgreSQL role → BYPASSRLS.
 *
 * ⚠️  REGLA DE USO: solo en rutas que ya validaron ownership explícitamente
 * en JS antes de llamar a este cliente. El bypass de RLS elimina la red de
 * seguridad de la BD. Cualquier uso nuevo requiere documentar el check previo
 * en el comentario del sitio de llamada. Ver notas-tecnicas.md §createAdminClient.
 */
export function createAdminClient() {
  return _createServerClient(
    urlSupabase(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      cookies: { getAll() { return [] }, setAll() {} },
    },
  )
}

/**
 * Anonymous-key server client. Use this when you specifically want RLS to
 * apply (e.g. acting on behalf of the signed-in user).
 *
 * Pass `{ forceSession: true }` to strip maxAge/expires and force a browser
 * session cookie (deleted on close). Default — no opts — uses the library's
 * 400-day maxAge so sessions survive browser closes.
 *
 * The "Mantener sesión iniciada" checkbox in the login form controls this:
 *   checked  → undefined (library default, 400 days)
 *   unchecked → { forceSession: true } (session cookie, expires on close)
 */
export async function createAnonServerClient(opts?: { forceSession?: boolean }) {
  const cookieStore = await cookies()
  return _createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              if (opts?.forceSession) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { maxAge: _m, expires: _e, ...sessionOptions } = options ?? {}
                cookieStore.set(name, value, sessionOptions)
              } else {
                cookieStore.set(name, value, options)
              }
            })
            // Sentinel read by proxy.ts on every token refresh to preserve the
            // user's "remember me" preference after the initial login cookies expire.
            cookieStore.set('sb-persist', opts?.forceSession ? '' : '1', {
              path: '/',
              sameSite: 'lax',
              httpOnly: false,
              maxAge: opts?.forceSession ? 0 : 400 * 24 * 60 * 60,
            })
          } catch {
            // Called from a Server Component — same caveat as createServerClient above.
          }
        },
      },
    },
  )
}

/**
 * Verifica la contraseña de una cuenta SIN tocar la sesión actual.
 * Usa un cliente desechable (sin cookies ni persistencia) y cierra
 * inmediatamente la sesión temporal que se crea.
 */
export async function verifyPassword(email: string, password: string): Promise<boolean> {
  const throwaway = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  )
  const { data, error } = await throwaway.auth.signInWithPassword({ email, password })
  if (error || !data.session) return false
  // Cierra solo la sesión temporal (scope local), no las demás del usuario
  await throwaway.auth.signOut({ scope: 'local' })
  return true
}
