/**
 * Opciones de la instalación que no son de marca ni de nicho.
 *
 * Cada opción trae el valor por defecto MÁS SEGURO y se cambia con una
 * variable de entorno (en el panel de tu hosting), sin tocar código.
 * El porqué de cada valor por defecto está en docs/DECISIONES.md.
 */

/** Edad que se marca en el formulario público para "menor de edad". */
export const RANGO_MENOR = '< 18'

export const opciones = {
  /**
   * ¿Se aceptan solicitudes en línea de personas menores de 18 años?
   * Por defecto NO: el formulario lo explica y pide contactar a la
   * organización. Con NEXT_PUBLIC_ACEPTA_MENORES=true se aceptan, pero
   * el formulario exige nombre y teléfono de la madre, padre o tutor y
   * su consentimiento del aviso de privacidad.
   */
  aceptaMenores: process.env.NEXT_PUBLIC_ACEPTA_MENORES === 'true',
}
