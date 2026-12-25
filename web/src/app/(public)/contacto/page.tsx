import type { Metadata } from 'next'
import { ContactForm } from './contact-form'
import { Badge } from '@/components/ui/badge'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { Mail, MessageCircle } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return {
  title: t('Contacto'),
  description: t('Escríbenos. Te responderá una persona del equipo.'),
}
}

export default async function ContactoPage() {
  const { t } = await getT()
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(60% 50% at 50% 0%, color-mix(in srgb, var(--brand-teal) 8%, transparent), transparent 65%), radial-gradient(45% 40% at 10% 90%, color-mix(in srgb, var(--brand-teal) 4%, transparent), transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-5xl px-4 py-14 md:py-20">
        <ScrollReveal>
          <Badge variant="teal" className="mb-3">{t('Contáctanos')}</Badge>
          <h1 className="font-titulos text-3xl md:text-5xl font-bold">{t('Contacto')}</h1>
          <p className="mt-4 text-brand-muted text-lg leading-relaxed max-w-xl">
            {t('Cuéntanos en qué podemos ayudarte. Te responderá una persona del equipo, normalmente en menos de 24 h.')}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_360px] items-start">
          {/* Form */}
          <ScrollReveal delay={80}>
            <ContactForm />
          </ScrollReveal>

          {/* Sidebar info */}
          <ScrollReveal delay={160} direction={t('right')}>
            <div className="flex flex-col gap-4">
              <div className="glass-surface rounded-2xl p-6">
                <h2 className="font-titulos text-lg font-semibold mb-4">{t('Otras formas de contacto')}</h2>
                <ul className="flex flex-col gap-4 text-sm">
                  <li className="flex items-start gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-brand-teal/10 flex items-center justify-center shrink-0">
                      <MessageCircle size={16} className="text-brand-teal" />
                    </div>
                    <div>
                      <p className="font-medium text-brand-text">{t('WhatsApp')}</p>
                      <p className="text-brand-muted">{t('La forma más rápida de hablar con coordinación.')}</p>
                    </div>
                  </li>
                  {siteConfig.social.instagramUrl && (
                  <li className="flex items-start gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-brand-teal/10 flex items-center justify-center shrink-0">
                      <svg xmlns={t('http://www.w3.org/2000/svg')} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-teal" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                    </div>
                    <div>
                      <p className="font-medium text-brand-text">{t('Instagram')}</p>
                      <a
                        href={siteConfig.social.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-muted hover:text-brand-teal transition-colors"
                      >
                        {siteConfig.social.instagramHandle}
                      </a>
                    </div>
                  </li>
                  )}
                  <li className="flex items-start gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-brand-teal/10 flex items-center justify-center shrink-0">
                      <Mail size={16} className="text-brand-teal" />
                    </div>
                    <div>
                      <p className="font-medium text-brand-text">{t('Correo')}</p>
                      <p className="text-brand-muted">{t('Para consultas formales y donaciones: {contactEmail}', { contactEmail: siteConfig.contactEmail })}</p>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="glass-surface rounded-2xl p-6">
                <div className="h-1 barra-acento rounded-full mb-4" aria-hidden />
                <p className="text-sm text-brand-muted leading-relaxed">
                  {t('Toda la información que compartas es confidencial y solo será vista por el equipo de coordinación de {nombre}.', { nombre: siteConfig.name })}
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </div>
  )
}
