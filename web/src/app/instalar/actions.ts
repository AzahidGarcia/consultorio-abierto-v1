'use server'

import { createHash, timingSafeEqual } from 'node:crypto'
import { headers } from 'next/headers'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { existeCoordinacion } from '@/lib/instalacion'
import { rateLimit } from '@/lib/rate-limit'
import { logAction } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marcaTexto } from '@/lib/idiomas/nucleo'

// ============================================================
// Crear la PRIMERA cuenta de coordinación (superadmin) desde /instalar.
//
// Solo funciona si:
//   1. todavía no existe ninguna cuenta superadmin activa, y
//   2. la variable CLAVE_INSTALACION está definida y la persona escribe
//      exactamente esa clave.
// Después el formulario desaparece para siempre. Las demás cuentas se
// crean desde el panel (Usuarios del sistema).
// ============================================================

const LARGO_MINIMO = 12

const esquema = z.object({
  clave:      z.string().min(1, marcaTexto('Escribe la clave de instalación.')).max(200),
  nombre:     z.string().trim().min(2, marcaTexto('Escribe tu nombre.')).max(120),
  usuario:    z.string().trim().toLowerCase().min(2).max(60)
                .regex(/^[a-z0-9_.-]+$/, marcaTexto('Usuario: solo letras minúsculas, números, guiones y puntos.')),
  correo:     z.string().trim().toLowerCase().email(marcaTexto('Correo inválido.')).max(160),
  contrasena: z.string().min(LARGO_MINIMO, marcaTexto('La contraseña debe tener al menos {n} caracteres.')).max(200),
})

// Compara en tiempo constante. Se comparan los hash (siempre de 32 bytes)
// para que el largo de la clave tampoco se pueda adivinar por el tiempo.
function claveCorrecta(escrita: string, real: string): boolean {
  const a = createHash('sha256').update(escrita, 'utf8').digest()
  const b = createHash('sha256').update(real, 'utf8').digest()
  return timingSafeEqual(a, b)
}

export type ResultadoPrimeraCuenta = { ok: true } | { ok: false; error: string }

export async function crearPrimeraCuenta(input: {
  clave: string; nombre: string; usuario: string; correo: string; contrasena: string
}): Promise<ResultadoPrimeraCuenta> {
  const { t } = await getT()
  // 5 intentos cada 15 minutos por IP: frena a quien intente adivinar la clave
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'desconocida'
  if (!rateLimit({ key: `instalar:${ip}`, max: 5, windowMs: 15 * 60_000 }).ok) {
    return { ok: false, error: t('Demasiados intentos. Espera 15 minutos.') }
  }

  const claveReal = String(process.env.CLAVE_INSTALACION ?? '').trim()
  if (!claveReal) {
    return { ok: false, error: t('Falta la variable CLAVE_INSTALACION en tu hosting. Defínela y vuelve a desplegar.') }
  }

  const datos = esquema.safeParse(input)
  if (!datos.success) return { ok: false, error: t(datos.error.issues[0]?.message ?? 'Datos inválidos.', { n: LARGO_MINIMO }) }
  if (!claveCorrecta(datos.data.clave.trim(), claveReal)) return { ok: false, error: t('La clave de instalación no coincide.') }

  // Se revisa otra vez justo antes de crear: si ya hay coordinación, no se permite
  const hay = await existeCoordinacion()
  if (hay === null) return { ok: false, error: t('No se pudo revisar la base de datos. Revisa la lista de verificación.') }
  if (hay) return { ok: false, error: t('Ya existe una cuenta de coordinación. Entra desde /login.') }

  const admin = createAdminClient()
  const { data: creado, error: errAuth } = await admin.auth.admin.createUser({
    email: datos.data.correo,
    password: datos.data.contrasena,
    email_confirm: true,   // no depende de que el correo (SMTP) ya funcione
    user_metadata: { full_name: datos.data.nombre },
  })
  if (errAuth || !creado?.user) {
    console.error('[instalar] auth:', errAuth?.message)
    const duplicado = errAuth?.message?.toLowerCase().includes('already')
    return { ok: false, error: duplicado ? t('Ya existe una cuenta con ese correo en Supabase.') : t('No se pudo crear la cuenta.') }
  }

  const { error: errPerfil } = await admin.from('profiles').upsert({
    user_id: creado.user.id,
    full_name: datos.data.nombre,
    username: datos.data.usuario,
    email: datos.data.correo,
    role: 'superadmin',
    is_active: true,
    // La contraseña la acaba de elegir la propia persona
    must_change_password: false,
  })
  if (errPerfil) {
    console.error('[instalar] perfil:', errPerfil.message)
    await admin.auth.admin.deleteUser(creado.user.id)
    return { ok: false, error: errPerfil.message.includes('username') ? t('Ese usuario ya existe.') : t('No se pudo crear el perfil.') }
  }

  await logAction({
    tableName: 'profiles', recordId: creado.user.id, action: 'create', userId: creado.user.id, role: 'superadmin',
    after: { origen: 'instalar', username: datos.data.usuario, role: 'superadmin' }, ip,
  })
  return { ok: true }
}
