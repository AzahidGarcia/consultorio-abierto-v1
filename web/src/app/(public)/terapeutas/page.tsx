import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import type { PublicTherapist } from '@/types/database'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { TerapeutasGrid } from './terapeutas-grid'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'

export const metadata: Metadata = {
  title: T.tituloProfesionales,
  description:
    `Conoce al equipo de ${T.profesional.plural} de ${siteConfig.name}, sus especialidades y disponibilidad.`,
}

export const dynamic = 'force-dynamic'

export default async function TerapeutasPage() {
  const supabase = await createServerClient()
  // Vista con solo columnas públicas (ya filtra is_public y status='active').
  // Nunca usar select('*') sobre therapists aquí: los datos llegan al navegador.
  const { data } = await supabase
    .from('public_therapists')
    .select('id, full_name, preferred_name, cedula, photo_url, specialties, bio_short, schedule_days')
    .order('preferred_name', { ascending: true })

  const therapists = (data || []) as PublicTherapist[]

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(55% 35% at 80% 0%, color-mix(in srgb, var(--brand-teal) 5%, transparent), transparent 70%), radial-gradient(45% 30% at 10% 60%, color-mix(in srgb, var(--brand-teal) 6%, transparent), transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-14 md:py-20">
        <ScrollReveal>
          <div className="mb-10">
            <Badge variant="teal" className="mb-3">Nuestro equipo</Badge>
            <h1 className="font-titulos text-3xl md:text-5xl font-bold leading-tight">
              {T.tituloProfesionales}
            </h1>
            <p className="mt-3 text-brand-muted text-lg max-w-2xl leading-relaxed">
              {`Conoce al equipo. Si tienes preferencia por alguien, escríbenos al agendar tu ${T.sesion.singular}.`}
            </p>
          </div>
        </ScrollReveal>
        <TerapeutasGrid therapists={therapists} />
      </div>
    </div>
  )
}
