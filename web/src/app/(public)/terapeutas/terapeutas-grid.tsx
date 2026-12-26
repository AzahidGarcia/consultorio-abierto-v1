'use client'

import * as React from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { T } from '@/config/nichos'
import { Input } from '@/components/ui/input'
import type { PublicTherapist } from '@/types/database'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

const SPECIALTY_COLORS: BadgeVariant[] = [
  'teal',
  'purple',
  'orange',
  'info',
  'success',
  'warning',
]

function colorForSpecialty(s: string): BadgeVariant {
  let n = 0
  for (let i = 0; i < s.length; i++) n += s.charCodeAt(i)
  return SPECIALTY_COLORS[n % SPECIALTY_COLORS.length]
}

const DAY_LABELS: Record<string, Texto> = {
  monday: marca('Lun'),
  tuesday: marca('Mar'),
  wednesday: marca('Mié'),
  thursday: marca('Jue'),
  friday: marca('Vie'),
  saturday: marca('Sáb'),
  sunday: marca('Dom'),
}

export function TerapeutasGrid({ therapists }: { therapists: PublicTherapist[] }) {
  const { t } = useT()
  const [filter, setFilter] = React.useState<string>('all')
  const [query, setQuery] = React.useState('')

  const allSpecialties = React.useMemo(() => {
    const set = new Set<string>()
    therapists.forEach((item) =>
      (item.specialties || []).forEach((s) => set.add(s)),
    )
    return Array.from(set).sort()
  }, [therapists])

  const filtered = therapists.filter((item) => {
    if (filter !== 'all' && !(item.specialties || []).includes(filter)) {
      return false
    }
    if (query) {
      const q = query.toLowerCase()
      const name = (item.preferred_name || item.full_name || '').toLowerCase()
      if (!name.includes(q)) return false
    }
    return true
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Input
          label={t('Buscar por nombre')}
          placeholder={t('Ej. Lucía')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {allSpecialties.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <FilterChip
              active={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              {t('Todas')}
            </FilterChip>
            {allSpecialties.map((s) => (
              <FilterChip
                key={s}
                active={filter === s}
                onClick={() => setFilter(s)}
              >
                {s}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-brand-muted">
            {t('No encontramos {profesionales} con ese criterio.')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-list">
          {filtered.map((item) => (
            <PublicTherapistCard key={item.id} therapist={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'filter-chip inline-flex h-9 items-center rounded-full border px-3 text-xs font-medium ' +
        (active
          ? 'border-brand-teal/40 bg-brand-teal/15 text-brand-teal shadow-[0_0_12px_color-mix(in_srgb,var(--brand-teal)_20%,transparent)]'
          : 'border-brand-border bg-brand-surface text-brand-muted hover:text-brand-text hover:border-brand-border/80')
      }
    >
      {children}
    </button>
  )
}

function PublicTherapistCard({ therapist }: { therapist: PublicTherapist }) {
  const { t } = useT()
  const name = therapist.preferred_name || therapist.full_name
  return (
    <Card className="card-spotlight hover:border-brand-teal/35 border border-brand-border bg-brand-surface">
      <CardContent className="p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar src={therapist.photo_url} name={name} size="lg" />
          <div className="min-w-0">
            <h3 className="font-titulos text-lg font-semibold truncate">
              {name}
            </h3>
            {therapist.cedula && (
              <p className="text-xs text-brand-muted">
                {t(T.credencial)} {therapist.cedula}
              </p>
            )}
          </div>
        </div>
        {therapist.bio_short && (
          <p className="text-sm text-brand-muted line-clamp-3">
            {therapist.bio_short}
          </p>
        )}
        {therapist.specialties && therapist.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {therapist.specialties.map((s) => (
              <Badge key={s} variant={colorForSpecialty(s)}>
                {s}
              </Badge>
            ))}
          </div>
        )}
        {therapist.schedule_days && therapist.schedule_days.length > 0 && (
          <div className="pt-2 border-t border-brand-border">
            <p className="text-xs text-brand-muted mb-1.5">{t('Días disponibles')}</p>
            <div className="flex flex-wrap gap-1">
              {therapist.schedule_days.map((d) => (
                <span
                  key={d}
                  className="inline-flex h-6 min-w-[36px] items-center justify-center rounded-md bg-brand-surface-2 text-xs text-brand-text px-2"
                >
                  {DAY_LABELS[d] ? t(DAY_LABELS[d]) : d}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
