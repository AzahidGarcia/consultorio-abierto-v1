import type { Metadata } from 'next'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'
import { getT } from '@/lib/idiomas/servidor'
import { Trans } from '@/lib/idiomas/trans'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Aviso de privacidad') }
}

/**
 * Aviso de privacidad integral (Ley Federal de Protección de Datos
 * Personales en Posesión de los Particulares, arts. 15 a 17).
 *
 * PLANTILLA: los datos de la organización salen de config/site.ts. Antes de
 * publicar, la organización debe revisar este texto con asesoría legal y
 * ajustarlo a lo que realmente hace con los datos.
 */
export default async function AvisoDePrivacidadPage() {
  const { t } = await getT()
  const p = siteConfig.privacy
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-brand-text">
      <h1 className="font-titulos text-3xl font-bold mb-2">{t('Aviso de privacidad')}</h1>
      <p className="text-sm text-brand-muted mb-10">{t('Última actualización: {lastUpdated}', { lastUpdated: p.lastUpdated })}</p>

      <div className="flex flex-col gap-8 leading-relaxed text-[15px]">
        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Quién es responsable de tus datos')}</h2>
          <p>
            {t('{legalName}, con domicilio en {address}, es responsable del uso y protección de tus datos personales.', { legalName: siteConfig.legalName, address: p.address })}
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Qué datos recabamos')}</h2>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>{t('Identificación y contacto: nombre, nombre preferido, rango de edad, teléfono y correo.')}</li>
            <li>{t('Datos de una persona de contacto en caso de emergencia (nombre y teléfono).')}</li>
            <li>
              <strong>{t('Datos personales sensibles:')}</strong>{' '}
              {t('el {valor}, las {notas} de tus {sesiones} y los documentos de tu {expediente}, que pueden revelar información sensible (por ejemplo, sobre tu salud).', { valor: T.motivo.toLowerCase() })}
            </li>
            <li>{t('Datos de pago de tus {sesiones} (monto, método y comprobante).')}</li>
          </ul>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Para qué los usamos')}</h2>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>{t('Dar seguimiento a tu solicitud y asignarte {profesional}.')}</li>
            <li>{t('Agendar, confirmar y recordarte tus {sesiones} (incluido WhatsApp, si lo aceptas).')}</li>
            <li>{t('Llevar tu {expediente} y el registro de pagos.')}</li>
            <li>{t('Contactar a tu persona de emergencia solo si tu seguridad está en riesgo.')}</li>
          </ul>
          <p className="mt-2">
            {t('Los datos sensibles (como los de salud) solo se tratan con tu consentimiento expreso, que das al enviar el formulario de solicitud.')}
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Con quién se comparten')}</h2>
          <p>
            {`Solo el equipo de coordinación y tu ${T.profesional.singular} ven tu ${T.expediente.singular}.`} Usamos proveedores de
            tecnología que guardan la información por nuestra cuenta (alojamiento de la base de datos y
            del sitio, y el servicio de mensajería); algunos pueden estar fuera de México. No vendemos
            ni cedemos tus datos.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Cuánto tiempo se guardan')}</h2>
          <p>
            {t('Mientras estés en atención y durante el tiempo que exija la normativa aplicable (por ejemplo, la del expediente clínico en servicios de salud). Después se bloquean y se eliminan.')}
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Tus derechos (ARCO)')}</h2>
          <p>
            {t('Puedes pedir acceso a tus datos, corregirlos, cancelarlos u oponerte a su uso, así como revocar tu consentimiento, escribiendo a')}{' '}<Trans texto={t('<1>{contactEmail}</1>. Te respondemos en un máximo de 20 días hábiles.', { contactEmail: p.contactEmail })} partes={[<a className="text-brand-teal underline" href={`mailto:${p.contactEmail}`} />]} />
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">{t('Cambios a este aviso')}</h2>
          <p>{t('Cualquier cambio se publicará en esta página con su fecha de actualización.')}</p>
        </section>
      </div>
    </main>
  )
}
