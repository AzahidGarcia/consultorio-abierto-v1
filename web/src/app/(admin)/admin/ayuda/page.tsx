import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ENTITY, GLOSSARY } from '@/lib/labels'
import { HELP_REGISTRY } from '@/lib/help-content'

export const metadata: Metadata = { title: 'Ayuda — Coordinación' }
export const dynamic = 'force-dynamic'

const ADMIN_ROUTES = [
  '/admin/dashboard',
  '/admin/calendario',
  '/admin/pacientes',
  '/admin/terapeutas',
  '/admin/aprobaciones',
  '/admin/pagos',
  '/admin/consultorios',
  '/admin/eventos',
  '/admin/reportes',
  '/admin/simulador',
  '/admin/configuracion',
  '/admin/usuarios',
]

export default async function AdminAyudaPage() {
  const profile = await requireRole(['superadmin', 'readonly'])
  const role = profile.role === 'superadmin' ? 'superadmin' : 'readonly'

  const articles = ADMIN_ROUTES.flatMap((route) => {
    const article = HELP_REGISTRY[route]?.[role]
    return article ? [{ route, ...article }] : []
  })

  const glossarySections = Object.entries(GLOSSARY)
  const sectionLabel: Record<string, string> = {
    patientStatus: `Estado de ${ENTITY.patient}`,
    sessionStatus: `Estado de ${ENTITY.session}`,
    approvalStatus: 'Estado de aprobación',
    approvalType: 'Tipos de solicitud',
    rooms: `Uso de ${ENTITY.rooms}`,
    paymentStatus: 'Estado de pago',
    operations: 'Conceptos operativos',
  }

  return (
    <div>
      <PageHeader
        title="Centro de ayuda"
        description="Guías rápidas por sección y glosario de términos."
      />

      <div className="flex flex-col gap-8">
        {/* Route guide */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-muted mb-4">
            Guías por sección
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {articles.map(({ route, title, summary, tips }) => (
              <Card key={route}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{title}</CardTitle>
                  <p className="text-[11px] font-mono text-brand-muted">{route}</p>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <p className="text-sm text-brand-muted leading-relaxed">{summary}</p>
                  {tips.length > 0 && (
                    <ul className="flex flex-col gap-1 mt-1">
                      {tips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-brand-muted">
                          <span className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-brand-teal/15 text-brand-teal flex items-center justify-center text-[9px] font-bold">
                            {i + 1}
                          </span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Glossary */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-muted mb-4">
            Glosario
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {glossarySections.map(([key, entries]) => (
              <Card key={key}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{sectionLabel[key] ?? key}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <dl className="divide-y divide-brand-border">
                    {entries.map(({ term, definition }) => (
                      <div key={term} className="px-5 py-2.5">
                        <dt className="text-xs font-semibold text-brand-text">{term}</dt>
                        <dd className="text-xs text-brand-muted mt-0.5 leading-snug">{definition}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
