import { NextResponse, type NextRequest } from 'next/server'
import { createAnonServerClient } from '@/lib/supabase/server'

// Destino del enlace de "Olvidé mi contraseña". Acepta los dos formatos que
// puede mandar Supabase:
//   ?token_hash=...&type=recovery  plantilla de docs/correos/. Funciona aunque
//                                  el correo se abra en otro dispositivo.
//   ?code=...                      plantilla por defecto (flujo PKCE). Solo en
//                                  el navegador donde se pidió el enlace.
// Con la sesión de recuperación abierta, manda a definir la contraseña nueva.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const code = searchParams.get('code')
  const invalido = NextResponse.redirect(`${origin}/recuperar?error=enlace`)

  // Sesión de navegador (sin "mantener sesión"): es solo para cambiar la contraseña.
  const supabase = await createAnonServerClient({ forceSession: true })
  let error
  if (tokenHash && type === 'recovery') {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' }))
  } else if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code))
  } else {
    return invalido
  }
  if (error) return invalido

  return NextResponse.redirect(`${origin}/cambiar-contrasena?recuperacion=1`)
}
