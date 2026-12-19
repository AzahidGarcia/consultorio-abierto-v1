import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { SolicitudForm } from './solicitud-form'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'

export const metadata: Metadata = {
  title: 'Solicitud de Atención',
  description: `Formulario de primer contacto para solicitar ${T.servicio} en ${siteConfig.name}.`,
  robots: 'noindex',
}

export default async function SolicitudPage() {
  const supabase = await createServerClient()
  const { data: therapists } = await supabase
    .from('public_therapists') // vista pública (migración 045)
    .select('id, preferred_name, full_name, specialties')
    .order('preferred_name')

  return <SolicitudForm therapists={therapists || []} />
}
