import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, createSignedUrl } from '@/lib/storage'
import { getT } from '@/lib/idiomas/servidor'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  // Solo coordinación (superadmin) y el/la terapeuta asignadx (validado abajo)
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const supabase = await createServerClient()

  const { data: patient } = await supabase
    .from('patients')
    .select('id, therapist_id, ine_url, agreement_url')
    .eq('id', id)
    .single()
  if (!patient) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }
  if (
    profile.role === 'admin' &&
    patient.therapist_id !== profile.therapist_id
  ) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const path = request.nextUrl.searchParams.get('path')
  if (!path) {
    return NextResponse.json({ error: t('Falta path.') }, { status: 400 })
  }
  if (path !== patient.ine_url && path !== patient.agreement_url) {
    return NextResponse.json(
      { error: t('Documento no asociado a este registro de {persona}.') },
      { status: 403 },
    )
  }

  // Bucket único de documentos de pacientes (privado). URL firmada de 10 min.
  const url = await createSignedUrl(createAdminClient(), BUCKETS.patientDocuments, path)
  if (!url) {
    return NextResponse.json(
      { error: t('No se pudo generar el enlace.') },
      { status: 500 },
    )
  }
  return NextResponse.json({ url })
}
