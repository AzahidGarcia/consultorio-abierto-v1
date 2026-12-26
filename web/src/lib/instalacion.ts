import { createAdminClient } from '@/lib/supabase/server'
import { NICHO } from '@/config/nichos'
import { siteConfig } from '@/config/site'
import { opciones } from '@/config/opciones'
import { revisarConfigPagos, urlBaseSitio, NOMBRE_VISIBLE_PROVEEDOR } from '@/lib/pagos-en-linea/config'
import type { Traductor } from '@/lib/idiomas/nucleo'

// ============================================================
// Lista de verificación de la instalación (página /instalar).
//
// EXCEPCIÓN DOCUMENTADA: usa el cliente con service-role sin sesión,
// porque /instalar se abre ANTES de que exista cualquier cuenta. Por eso
// aquí solo se hacen lecturas que devuelven sí/no o un conteo: nunca
// datos de personas ni valores de variables (solo sus NOMBRES).
// ============================================================

export type EstadoPaso = 'ok' | 'falta' | 'aviso'

export interface PasoVerificacion {
  titulo: string
  estado: EstadoPaso
  detalle: string
}

// Variables obligatorias (solo se revisa si tienen algo escrito)
const VARIABLES_SUPABASE = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'] as const

// Tablas que crea supabase/instalacion-completa.sql. cobros_en_linea es de
// la migración 048: si falta, la base está instalada pero desactualizada.
const TABLAS = ['profiles', 'therapists', 'patients', 'sessions', 'payments', 'system_config', 'rooms', 'pending_approvals'] as const

const tiene = (nombre: string) => String(process.env[nombre] ?? '').trim() !== ''

export function supabaseConfigurado(): boolean {
  return VARIABLES_SUPABASE.every(tiene)
}

// ¿Ya existe una cuenta de coordinación (superadmin) activa? null = no se pudo revisar.
export async function existeCoordinacion(): Promise<boolean | null> {
  if (!supabaseConfigurado()) return null
  try {
    const { count, error } = await createAdminClient()
      .from('profiles')
      .select('user_id', { count: 'exact', head: true })
      .eq('role', 'superadmin')
      .eq('is_active', true)
    if (error) return null
    return (count ?? 0) > 0
  } catch {
    return null
  }
}

// Revisa todo y devuelve la lista de pasos en el orden en que se instalan.
export async function revisarInstalacion(hayCoordinacion: boolean | null, t: Traductor['t']): Promise<PasoVerificacion[]> {
  const pasos: PasoVerificacion[] = []

  // 1. Variables de Supabase
  const faltanVars = VARIABLES_SUPABASE.filter((v) => !tiene(v))
  pasos.push({
    titulo: t('Variables de Supabase'),
    estado: faltanVars.length === 0 ? 'ok' : 'falta',
    detalle: faltanVars.length === 0
      ? t('Las variables de Supabase tienen valor.')
      : t('Faltan en tu hosting: {variables}.', { variables: faltanVars.join(', ') }),
  })

  // 2. Base de datos
  if (faltanVars.length > 0) {
    pasos.push({ titulo: t('Base de datos'), estado: 'falta', detalle: t('No se puede revisar sin las variables de Supabase.') })
  } else {
    const db = createAdminClient()
    const faltanTablas: string[] = []
    for (const tabla of TABLAS) {
      const { error } = await db.from(tabla).select('*', { count: 'exact', head: true })
      if (error) faltanTablas.push(tabla)
    }
    const { error: error048 } = await db.from('cobros_en_linea').select('id', { count: 'exact', head: true })
    if (faltanTablas.length === TABLAS.length) {
      pasos.push({ titulo: t('Base de datos'), estado: 'falta', detalle: t('No se encontraron las tablas. Pega supabase/instalacion-completa.sql en Supabase > SQL Editor > Run.') })
    } else if (faltanTablas.length > 0) {
      pasos.push({ titulo: t('Base de datos'), estado: 'falta', detalle: t('Faltan tablas: {tablas}. La instalación quedó a medias.', { tablas: faltanTablas.join(', ') }) })
    } else if (error048) {
      pasos.push({ titulo: t('Base de datos'), estado: 'falta', detalle: t('Falta la migración 048 (pago en línea y datos de tutor). Aplica las migraciones pendientes.') })
    } else {
      pasos.push({ titulo: t('Base de datos'), estado: 'ok', detalle: t('Todas las tablas están creadas.') })
    }
  }

  // 3. Cuenta de coordinación
  pasos.push({
    titulo: t('Cuenta de coordinación'),
    estado: hayCoordinacion ? 'ok' : 'falta',
    detalle: hayCoordinacion === null
      ? t('No se pudo revisar (revisa la base de datos).')
      : hayCoordinacion ? t('Ya existe al menos una cuenta de coordinación.') : t('Todavía no hay ninguna. Créala con el formulario de abajo.'),
  })

  // 4. Clave de instalación
  pasos.push({
    titulo: t('Clave de instalación (CLAVE_INSTALACION)'),
    estado: hayCoordinacion ? (tiene('CLAVE_INSTALACION') ? 'aviso' : 'ok') : (tiene('CLAVE_INSTALACION') ? 'ok' : 'falta'),
    detalle: hayCoordinacion
      ? (tiene('CLAVE_INSTALACION') ? t('Ya no hace falta: puedes borrarla de tu hosting.') : t('No está definida (ya no hace falta).'))
      : (tiene('CLAVE_INSTALACION') ? t('Definida. La necesitas para crear la primera cuenta.') : t('Defínela en tu hosting para poder crear la primera cuenta.')),
  })

  // 5. URL del sitio
  pasos.push({
    titulo: t('Dirección del sitio (NEXT_PUBLIC_SITE_URL)'),
    estado: urlBaseSitio(process.env.NEXT_PUBLIC_SITE_URL) ? 'ok' : 'aviso',
    detalle: urlBaseSitio(process.env.NEXT_PUBLIC_SITE_URL)
      ? t('Definida. Agrégala también en Supabase > Authentication > URL Configuration.')
      : t('Escribe la dirección pública (por ejemplo https://miconsultorio.mx). La usan los correos y el pago en línea.'),
  })

  // 6. Nicho y valores sugeridos
  pasos.push({
    titulo: t('Tipo de práctica (nicho)'),
    estado: tiene('NEXT_PUBLIC_NICHO') ? 'ok' : 'aviso',
    detalle: [
      `${t(NICHO.nombre)}.`,
      tiene('NEXT_PUBLIC_NICHO') ? '' : t('NEXT_PUBLIC_NICHO no está definido: se usa el genérico.'),
      NICHO.sugerido.repartoConOrganizacion
        ? t('Sugerido: {sesiones} de {n} minutos; con reparto entre organización y profesional.', { n: NICHO.sugerido.duracionSesionMin })
        : t('Sugerido: {sesiones} de {n} minutos; práctica individual (en Configuración pon el porcentaje del profesional en 100).', { n: NICHO.sugerido.duracionSesionMin }),
      t('Ajusta esos valores en Configuración > Parámetros del sistema.'),
    ].filter(Boolean).join(' '),
  })

  // 7. Pago en línea (opcional)
  const pagos = revisarConfigPagos(process.env)
  if (pagos.proveedor === 'desactivado') {
    pasos.push({
      titulo: t('Pago en línea (opcional)'),
      estado: pagos.aviso ? 'aviso' : 'ok',
      detalle: pagos.aviso ? t(pagos.aviso) : t('Desactivado: los pagos se registran a mano (efectivo y transferencia), como siempre.'),
    })
  } else {
    const nombre = NOMBRE_VISIBLE_PROVEEDOR[pagos.proveedor]
    pasos.push({
      titulo: t('Pago en línea (opcional)'),
      estado: !pagos.listo ? 'falta' : pagos.recomendadas.length > 0 ? 'aviso' : 'ok',
      detalle: !pagos.listo
        ? t('{nombre}: faltan {variables}. Mientras tanto queda apagado.', { nombre, variables: pagos.faltan.join(', ') })
        : [
            t('{nombre}: listo. Pega {url} como URL de avisos (webhook) en {nombre}.', { nombre, url: `${urlBaseSitio(process.env.NEXT_PUBLIC_SITE_URL)}/api/pagos-en-linea/aviso` }),
            pagos.recomendadas.length > 0 ? t('Recomendado: {variables}.', { variables: pagos.recomendadas.join(', ') }) : '',
          ].filter(Boolean).join(' '),
    })
  }

  // 8. Correo
  pasos.push({
    titulo: t('Correo (SMTP)'),
    estado: 'aviso',
    detalle: t('No se puede revisar desde aquí. Sin SMTP propio en Supabase, el correo para recuperar contraseña solo llega al equipo del proyecto de Supabase (manual técnico, sección de correo).'),
  })

  // 9. Menores de edad
  pasos.push({
    titulo: t('Solicitudes de menores de edad'),
    estado: 'ok',
    detalle: opciones.aceptaMenores
      ? t('Se aceptan en línea con datos y consentimiento de madre, padre o tutor.')
      : t('No se aceptan en línea (valor por defecto). Para aceptarlas: NEXT_PUBLIC_ACEPTA_MENORES=true.'),
  })

  // 10. Aviso de privacidad
  const esPlantilla = siteConfig.privacy.address === 'Domicilio de tu organización' || siteConfig.privacy.contactEmail.endsWith('@example.org')
  pasos.push({
    titulo: t('Aviso de privacidad'),
    estado: esPlantilla ? 'aviso' : 'ok',
    detalle: esPlantilla
      ? t('Sigue siendo la plantilla: llena NEXT_PUBLIC_RAZON_SOCIAL, NEXT_PUBLIC_DOMICILIO y NEXT_PUBLIC_CORREO_PRIVACIDAD y pide a un abogado que lo revise.')
      : t('Con los datos de tu organización. Recuerda que lo revise un abogado.'),
  })

  return pasos
}
