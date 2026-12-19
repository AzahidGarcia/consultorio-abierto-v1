import type { Metadata } from 'next'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'

export const metadata: Metadata = { title: 'Aviso de privacidad' }

/**
 * Aviso de privacidad integral (Ley Federal de Protección de Datos
 * Personales en Posesión de los Particulares, arts. 15 a 17).
 *
 * PLANTILLA: los datos de la organización salen de config/site.ts. Antes de
 * publicar, la organización debe revisar este texto con asesoría legal y
 * ajustarlo a lo que realmente hace con los datos.
 */
export default function AvisoDePrivacidadPage() {
  const p = siteConfig.privacy
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-brand-text">
      <h1 className="font-titulos text-3xl font-bold mb-2">Aviso de privacidad</h1>
      <p className="text-sm text-brand-muted mb-10">Última actualización: {p.lastUpdated}</p>

      <div className="flex flex-col gap-8 leading-relaxed text-[15px]">
        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Quién es responsable de tus datos</h2>
          <p>
            {siteConfig.legalName}, con domicilio en {p.address}, es responsable del uso y protección
            de tus datos personales.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Qué datos recabamos</h2>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>Identificación y contacto: nombre, nombre preferido, rango de edad, teléfono y correo.</li>
            <li>Datos de una persona de contacto en caso de emergencia (nombre y teléfono).</li>
            <li>
              <strong>Datos personales sensibles:</strong>{' '}
              {`el ${T.motivo.toLowerCase()}, las ${T.nota.plural} de tus ${T.sesion.plural} y los documentos de tu ${T.expediente.singular}, que pueden revelar información sensible (por ejemplo, sobre tu salud).`}
            </li>
            <li>{`Datos de pago de tus ${T.sesion.plural} (monto, método y comprobante).`}</li>
          </ul>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Para qué los usamos</h2>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>{`Dar seguimiento a tu solicitud y asignarte ${T.profesional.singular}.`}</li>
            <li>{`Agendar, confirmar y recordarte tus ${T.sesion.plural} (incluido WhatsApp, si lo aceptas).`}</li>
            <li>{`Llevar tu ${T.expediente.singular} y el registro de pagos.`}</li>
            <li>Contactar a tu persona de emergencia solo si tu seguridad está en riesgo.</li>
          </ul>
          <p className="mt-2">
            Los datos sensibles (como los de salud) solo se tratan con tu consentimiento expreso, que das
            al enviar el formulario de solicitud.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Con quién se comparten</h2>
          <p>
            {`Solo el equipo de coordinación y tu ${T.profesional.singular} ven tu ${T.expediente.singular}.`} Usamos proveedores de
            tecnología que guardan la información por nuestra cuenta (alojamiento de la base de datos y
            del sitio, y el servicio de mensajería); algunos pueden estar fuera de México. No vendemos
            ni cedemos tus datos.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Cuánto tiempo se guardan</h2>
          <p>
            Mientras estés en atención y durante el tiempo que exija la normativa aplicable (por
            ejemplo, la del expediente clínico en servicios de salud). Después se bloquean y se eliminan.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Tus derechos (ARCO)</h2>
          <p>
            Puedes pedir acceso a tus datos, corregirlos, cancelarlos u oponerte a su uso, así como
            revocar tu consentimiento, escribiendo a{' '}
            <a className="text-brand-teal underline" href={`mailto:${p.contactEmail}`}>{p.contactEmail}</a>.
            Te respondemos en un máximo de 20 días hábiles.
          </p>
        </section>

        <section>
          <h2 className="font-titulos text-xl font-semibold mb-2">Cambios a este aviso</h2>
          <p>Cualquier cambio se publicará en esta página con su fecha de actualización.</p>
        </section>
      </div>
    </main>
  )
}
