import Link from 'next/link'
import { Logo } from './logo'
import { siteConfig } from '@/config/site'
import { Trans } from '@/lib/idiomas/trans'
import { getT } from '@/lib/idiomas/servidor'
import { SelectorIdioma } from '@/components/shared/selector-idioma'

export async function Footer() {
  const { t } = await getT()
  const legal = t(siteConfig.legalName)
  const year = new Date().getFullYear()
  return (
    <footer className="bg-brand-surface mt-16">
      <div className="h-0.5 barra-acento w-full" aria-hidden />
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo size="md" />
          <p className="mt-3 text-sm text-brand-muted max-w-sm">
            {t(siteConfig.description)}
          </p>
        </div>
        <div>
          <h4 className="font-titulos font-semibold text-sm mb-3">{t('Servicios')}</h4>
          <ul className="flex flex-col gap-2 text-sm text-brand-muted">
            <li>
              <Link
                href="/terapeutas"
                className="hover:text-brand-teal transition-colors"
              >
                {t('Conoce al equipo de {profesionales}')}
              </Link>
            </li>
            <li>
              <Link
                href="/como-agendar"
                className="hover:text-brand-teal transition-colors"
              >
                {t('Cómo agendar')}
              </Link>
            </li>
            {/* Solo si los donativos están encendidos en la configuración */}
            {siteConfig.donations.enabled && (
            <li>
              <Link
                href="/donantes"
                className="hover:text-brand-teal transition-colors"
              >
                {t('Donar')}
              </Link>
            </li>
            )}
          </ul>
        </div>
        <div>
          <h4 className="font-titulos font-semibold text-sm mb-3">{t('Contacto')}</h4>
          <ul className="flex flex-col gap-2 text-sm text-brand-muted">
            <li>
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="hover:text-brand-teal transition-colors"
              >
                {siteConfig.contactEmail}
              </a>
            </li>
            <li>
              <Link
                href="/contacto"
                className="hover:text-brand-teal transition-colors"
              >
                {t('Formulario de contacto')}
              </Link>
            </li>
            <li>{t(siteConfig.location)}</li>
            {/* El enlace a Instagram solo se muestra si está configurado */}
            {siteConfig.social.instagramUrl && (
            <li>
              <a
                href={siteConfig.social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-brand-teal transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
                {siteConfig.social.instagramHandle}
              </a>
            </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-brand-border">
        <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-brand-muted">
          {/* Agrega punto solo si la razón social no termina en uno (p. ej. "A.C.") */}
          <p>{t('© {anio} {nombre} Todos los derechos reservados.', { anio: year, nombre: legal.endsWith('.') ? legal : `${legal}.` })}</p>
          <p>
            <Trans
              texto={t('Sus datos están protegidos. Lea nuestro <1>aviso de privacidad</1> antes de compartir información sensible.')}
              partes={[<a href="/aviso-de-privacidad" className="underline hover:text-brand-text" />]}
            />
          </p>
          <SelectorIdioma />
        </div>
      </div>
    </footer>
  )
}
