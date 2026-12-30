import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { faltaSegundoPaso, RUTA_SEGUNDO_PASO } from '@/lib/mfa'
import { COOKIE_IDIOMA, COOKIE_IDIOMA_SYNC, DURACION_IDIOMA_SYNC, esIdiomaGuardable } from '@/lib/idiomas/nucleo'

const UN_ANIO = 60 * 60 * 24 * 365

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  // Preserve the "remember me" preference set at login time across token refreshes.
  // sb-persist=1 means the user checked the box → keep library defaults (400 days).
  // Absent or empty means the user wants a session cookie → strip maxAge/expires.
  const persist = request.cookies.get('sb-persist')?.value === '1'

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => {
            if (persist) {
              supabaseResponse.cookies.set(name, value, options)
            } else {
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const { maxAge: _m, expires: _e, ...sessionOptions } = options
              supabaseResponse.cookies.set(name, value, sessionOptions)
            }
          })
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Idioma guardado en la cuenta → cookie "idioma" (la que lee el servidor
  // al pintar, ver lib/idiomas/servidor.ts). Así el idioma sigue a la persona
  // en cualquier equipo sin consultar la base en cada página: solo se lee
  // cuando "idioma_sync" no trae el id de esta sesión (dura 10 minutos).
  // Solo en GET: un POST puede ser justo la acción del selector que cambia el
  // idioma, y no queremos taparla con el valor anterior.
  if (user && request.method === 'GET' && request.cookies.get(COOKIE_IDIOMA_SYNC)?.value !== user.id) {
    // Mismo cliente: con la sesión del usuario, así que pasa por RLS
    const { data: cuenta, error } = await supabase
      .from('profiles')
      .select('idioma')
      .eq('user_id', user.id)
      .maybeSingle()
    // Sin fila (por ejemplo, falta el código de la verificación en dos pasos y
    // la base no muestra el perfil, migración 047) o con error: no se marca
    // como sincronizado, para volver a intentar en la siguiente petición.
    if (!error && cuenta) {
      // Secure solo si la petición llegó por https (las pruebas e2e corren el
      // build de producción sobre http://127.0.0.1 y ahí una cookie Secure no se guarda)
      const seguro = request.nextUrl.protocol === 'https:' ||
        request.headers.get('x-forwarded-proto')?.split(',')[0].trim() === 'https'
      if (esIdiomaGuardable(cuenta.idioma)) {
        // En la petición (para que esta misma página ya salga en su idioma)...
        request.cookies.set(COOKIE_IDIOMA, cuenta.idioma)
        const anterior = supabaseResponse
        supabaseResponse = NextResponse.next({ request })
        anterior.cookies.getAll().forEach((c) => supabaseResponse.cookies.set(c))
        // ...y en la respuesta (para el navegador)
        supabaseResponse.cookies.set(COOKIE_IDIOMA, cuenta.idioma, {
          path: '/', maxAge: UN_ANIO, sameSite: 'lax', secure: seguro,
        })
      }
      supabaseResponse.cookies.set(COOKIE_IDIOMA_SYNC, user.id, {
        path: '/', maxAge: DURACION_IDIOMA_SYNC, httpOnly: true, sameSite: 'lax', secure: seguro,
      })
    }
  }

  // Carry refreshed session cookies onto any redirect so the browser never
  // loses a token that was just rotated by getUser() above. También lleva las
  // cookies de idioma que se acaban de poner arriba.
  function redirect(url: URL | string) {
    const dest = typeof url === 'string' ? new URL(url, request.url) : url
    const res = NextResponse.redirect(dest)
    supabaseResponse.cookies.getAll().forEach((c) => res.cookies.set(c))
    return res
  }

  const { pathname } = request.nextUrl
  const isAdminRoute = pathname.startsWith('/admin')
  const isTerapeutaRoute = pathname.startsWith('/terapeuta')
  const isCalendarioRoute = pathname.startsWith('/calendario')
  const isSeguridadRoute = pathname.startsWith('/seguridad')
  const isProtected = isAdminRoute || isTerapeutaRoute || isCalendarioRoute || isSeguridadRoute

  if (!isProtected) return supabaseResponse

  if (!user) {
    return redirect('/login')
  }

  // Verificación en dos pasos: antes de leer el perfil, porque sin el código
  // la base de datos no lo muestra (migración 047).
  if (await faltaSegundoPaso(supabase, user)) {
    return redirect(RUTA_SEGUNDO_PASO)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active, must_change_password')
    .eq('user_id', user.id)
    .single()

  if (!profile || !profile.is_active) {
    const url = new URL('/login', request.url)
    url.searchParams.set('reason', 'inactive')
    return redirect(url)
  }

  // Cuentas con contraseña temporal (o recién creadas) deben cambiarla antes
  // de usar el sistema. /cambiar-contrasena no está en el matcher, no hay bucle.
  if (profile.must_change_password) {
    return redirect('/cambiar-contrasena')
  }

  const role = profile.role as 'superadmin' | 'admin' | 'readonly' | 'calendar'

  // /seguridad (activar o quitar la verificación en dos pasos) es para todos los roles.
  if (isSeguridadRoute) return supabaseResponse

  // Admin route group: superadmin everywhere; readonly only /admin/reportes;
  // admin (therapist) gets bounced to their portal.
  if (isAdminRoute) {
    if (role === 'admin') return redirect('/terapeuta/dashboard')
    if (role === 'calendar') return redirect('/calendario')
    if (role === 'readonly' && pathname !== '/admin/reportes') return redirect('/admin/reportes')
    if (role !== 'superadmin' && role !== 'readonly') return redirect('/login')
  }

  if (isTerapeutaRoute) {
    if (role === 'superadmin') return redirect('/admin/dashboard')
    if (role === 'readonly') return redirect('/admin/reportes')
    if (role === 'calendar') return redirect('/calendario')
    if (role !== 'admin') return redirect('/login')
  }

  if (isCalendarioRoute) {
    if (role !== 'calendar') {
      // Other roles have their own portals
      if (role === 'superadmin') return redirect('/admin/dashboard')
      if (role === 'admin') return redirect('/terapeuta/dashboard')
      if (role === 'readonly') return redirect('/admin/reportes')
      return redirect('/login')
    }
  }

  return supabaseResponse
}

// Las rutas públicas (sitio, /login) no pasan por aquí: ahí el idioma sale de
// la cookie que ya tenga el navegador, y el selector la escribe directo.
export const config = {
  matcher: ['/admin/:path*', '/terapeuta/:path*', '/calendario/:path*', '/seguridad/:path*'],
}
