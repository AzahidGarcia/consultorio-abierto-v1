/**
 * Utilidades para Supabase Storage.
 *
 * Desde la migración 045 todos los buckets son PRIVADOS. Reglas:
 *   - En la base de datos se guarda la RUTA del objeto (p. ej. "<id>/recibo.pdf"),
 *     nunca una URL pública.
 *   - Para mostrar un archivo, una ruta de API valida permisos y entrega una
 *     URL firmada de corta duración (SIGNED_URL_TTL_SECONDS).
 *   - Toda subida pasa por validateUpload() (tipo MIME + tamaño).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Traductor } from '@/lib/idiomas/nucleo'

/** Nombres de buckets (un solo lugar para evitar nombres duplicados). */
export const BUCKETS = {
  paymentReceipts: 'payment-receipts',
  therapistDocs: 'therapist-docs',
  patientDocuments: 'patient-documents',
} as const

/**
 * Bucket antiguo de documentos de pacientes. Solo se usa como respaldo de
 * lectura para instalaciones que ya tenían archivos ahí.
 */
export const LEGACY_PATIENT_DOCS_BUCKET = 'patient-docs'

/** Duración de las URLs firmadas: 10 minutos. */
export const SIGNED_URL_TTL_SECONDS = 600

/** Tamaño máximo de archivo: 4 MB (el límite de cuerpo en Vercel es ~4.5 MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/** Tipos permitidos y la extensión con la que se guardan. */
const ALLOWED_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export type UploadCheck =
  | { ok: true; ext: string; contentType: string }
  | { ok: false; error: string; status: number }

/**
 * Valida un archivo subido. `allowed` permite restringir aún más la lista
 * (por ejemplo, solo PDF para documentos que se firman).
 * La extensión se deriva del tipo MIME, no del nombre que manda el cliente.
 */
export function validateUpload(
  t: Traductor['t'],
  file: File | null,
  allowed: string[] = Object.keys(ALLOWED_MIME),
): UploadCheck {
  if (!file) return { ok: false, error: t('Archivo requerido.'), status: 400 }
  if (file.size === 0) return { ok: false, error: t('El archivo está vacío.'), status: 400 }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: t('El archivo supera el límite de 4 MB.'), status: 413 }
  }
  const ext = ALLOWED_MIME[file.type]
  if (!ext || !allowed.includes(file.type)) {
    const names = allowed.map((m) => ALLOWED_MIME[m]?.toUpperCase()).filter(Boolean).join(', ')
    return { ok: false, error: t('Tipo de archivo no permitido. Usa: {tipos}.', { tipos: names }), status: 415 }
  }
  return { ok: true, ext, contentType: file.type }
}

/**
 * Convierte un valor guardado en BD a ruta de objeto.
 * Compatibilidad: registros antiguos guardaban la URL pública completa
 * (".../storage/v1/object/public/<bucket>/<ruta>"); de ahí se extrae la ruta.
 */
export function toStoragePath(value: string | null | undefined, bucket: string): string | null {
  if (!value) return null
  if (!/^https?:\/\//i.test(value)) return value
  try {
    const { pathname } = new URL(value)
    const markers = [`/object/public/${bucket}/`, `/object/sign/${bucket}/`, `/object/authenticated/${bucket}/`]
    for (const m of markers) {
      const i = pathname.indexOf(m)
      if (i >= 0) return decodeURIComponent(pathname.slice(i + m.length))
    }
  } catch {
    // URL inválida: se trata como "sin archivo"
  }
  return null
}

/**
 * Genera una URL firmada (10 min) para un objeto. Devuelve null si no existe
 * o si hubo error. Llamar SOLO después de validar permisos en la ruta.
 */
export async function createSignedUrl(
  supabase: SupabaseClient,
  bucket: string,
  pathOrUrl: string | null | undefined,
  opts?: { download?: string | boolean },
): Promise<string | null> {
  const path = toStoragePath(pathOrUrl, bucket)
  if (!path) return null
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS, opts?.download ? { download: opts.download } : undefined)
  if (error || !data) {
    console.error(`[storage] no se pudo firmar ${bucket}/${path}:`, error?.message)
    return null
  }
  return data.signedUrl
}
