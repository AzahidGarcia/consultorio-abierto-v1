'use client'

// ============================================================
// Asistente de IA del panel (chat para el equipo).
//
// Un botón flotante abajo a la derecha (encima del botón de ayuda "?" y de la
// barra inferior del portal en celular) abre un panel lateral; en celular el
// panel ocupa toda la pantalla. La conversación vive solo en esta pestaña:
// no se guarda en ningún lado y se pierde al recargar.
//
// Lo monta <AsistenteDelPanel> (asistente-del-panel.tsx), que decide desde el
// servidor si está activo. La llave del proveedor nunca llega aquí.
// Colores y esquinas salen de los tokens de apariencia (brand-*, rounded-tema).
// ============================================================

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { useT } from '@/lib/idiomas/cliente'
import { Trans } from '@/lib/idiomas/trans'

// Mismos límites que valida el servidor (src/lib/asistente/nucleo.ts)
const MAX_MENSAJES = 20
const MAX_TEXTO = 2000

type Mensaje = { rol: 'usuario' | 'asistente'; texto: string }

interface Props {
  /** true si el servidor tiene un proveedor configurado. */
  activo: boolean
  /** true si lo escrito no sale del servidor de la organización (modelo local o demo). */
  procesoLocal: boolean
  /** Solo para administración cuando no está activo: qué variable falta o está mal. */
  aviso: string | null
  /** Tres preguntas de ejemplo para el chat vacío. */
  sugerencias: string[]
}

export function Asistente({ activo, procesoLocal, aviso, sugerencias }: Props) {
  const { t } = useT()
  const pathname = usePathname()
  const [abierto, setAbierto] = React.useState(false)
  const [mensajes, setMensajes] = React.useState<Mensaje[]>([])
  const [texto, setTexto] = React.useState('')
  const [pensando, setPensando] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const campoRef = React.useRef<HTMLTextAreaElement>(null)
  const finRef = React.useRef<HTMLDivElement>(null)
  const botonRef = React.useRef<HTMLButtonElement>(null)
  const fueAbierto = React.useRef(false)

  // Al abrir, el cursor va al campo de texto; Escape cierra el panel.
  // Al cerrar, el foco regresa al botón (para quien navega con teclado).
  React.useEffect(() => {
    if (!abierto) {
      if (fueAbierto.current) botonRef.current?.focus()
      return
    }
    fueAbierto.current = true
    campoRef.current?.focus()
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto])

  // En celular el panel ocupa toda la pantalla: mientras está abierto, la página
  // de atrás no se desplaza (así no se ven sus barras de desplazamiento encima).
  React.useEffect(() => {
    if (!abierto || window.matchMedia('(min-width: 768px)').matches) return
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [abierto])

  // Cada mensaje nuevo se muestra sin tener que bajar a mano
  React.useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end' })
  }, [mensajes, pensando, error])

  async function enviar(pregunta: string) {
    const limpia = pregunta.trim()
    if (!limpia || pensando || !activo) return
    // Solo se mandan los últimos mensajes; el servidor recorta otra vez
    const conversacion: Mensaje[] = [...mensajes, { rol: 'usuario' as const, texto: limpia }].slice(-MAX_MENSAJES)
    setMensajes(conversacion)
    setTexto('')
    setError(null)
    setPensando(true)
    try {
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: conversacion, ruta: pathname }),
      })
      const datos = (await res.json().catch(() => ({}))) as { texto?: string; error?: string }
      if (!res.ok || !datos.texto) {
        setError(datos.error ?? t('El asistente no pudo responder. Intenta de nuevo.'))
      } else {
        setMensajes((prev) => [...prev, { rol: 'asistente', texto: datos.texto as string }])
      }
    } catch {
      setError(t('No hay conexión con el servidor. Intenta de nuevo.'))
    } finally {
      setPensando(false)
      campoRef.current?.focus()
    }
  }

  function alEnviar(e: React.FormEvent) {
    e.preventDefault()
    void enviar(texto)
  }

  // Enter envía; Shift+Enter hace salto de línea
  function alTeclearCampo(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void enviar(texto)
    }
  }

  // Las palabras del nicho dicen "pacientes", "clientes", "estudiantes"...
  const avisoPrivacidad = procesoLocal
    ? t('No escribas datos personales de {personas}. Lo que escribas se procesa en el servidor de tu organización.')
    : t('No escribas datos personales de {personas}. Lo que escribas se envía al proveedor de IA que configuró tu organización.')

  return (
    <>
      {/* Encima del botón "?" (bottom-24 / md:bottom-8) y de la barra inferior del celular */}
      {!abierto && (
        <button
          ref={botonRef}
          type="button"
          onClick={() => setAbierto(true)}
          aria-haspopup="dialog"
          className="fixed bottom-36 right-4 z-40 flex items-center gap-2 h-10 px-4 rounded-full bg-brand-teal text-brand-bg text-sm font-semibold shadow-lg hover:opacity-90 transition-opacity md:bottom-20 md:right-8"
        >
          <Sparkles size={16} aria-hidden="true" />
          {t('Asistente')}
        </button>
      )}

      {abierto && (
        <section
          role="dialog"
          aria-label={t('Asistente')}
          data-testid="asistente-panel"
          className="fixed inset-0 z-50 flex flex-col bg-brand-surface md:inset-y-0 md:left-auto md:right-0 md:w-[26rem] md:border-l md:border-brand-border md:shadow-xl"
        >
          {/* Encabezado */}
          <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-brand-border">
            <div className="flex items-center gap-2 text-brand-teal">
              <Sparkles size={18} aria-hidden="true" />
              <h2 className="font-titulos font-semibold text-brand-text">{t('Asistente')}</h2>
            </div>
            <div className="flex items-center gap-1">
              {mensajes.length > 0 && (
                <button
                  type="button"
                  aria-label={t('Nueva conversación')}
                  title={t('Nueva conversación')}
                  onClick={() => { setMensajes([]); setError(null) }}
                  disabled={pensando}
                  className="p-2 rounded-tema text-brand-muted hover:text-brand-text hover:bg-brand-surface-2 disabled:opacity-50"
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button
                type="button"
                aria-label={t('Cerrar')}
                onClick={() => setAbierto(false)}
                className="p-2 rounded-tema text-brand-muted hover:text-brand-text hover:bg-brand-surface-2"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {activo ? (
            <>
              {/* Aviso de privacidad: siempre visible */}
              <p className="mx-4 mt-3 rounded-tema border border-brand-warning/30 bg-brand-warning/10 px-3 py-2 text-xs text-brand-text">
                {avisoPrivacidad}
              </p>

              {/* Conversación */}
              <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3" aria-live="polite">
                {mensajes.length === 0 && (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-brand-muted">
                      {t('Pregúntame cómo usar el sistema o pídeme ayuda para redactar un texto. No tengo acceso a los datos del sistema.')}
                    </p>
                    {sugerencias.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void enviar(s)}
                        className="text-left text-sm rounded-tema border border-brand-border px-3 py-2 text-brand-text hover:border-brand-teal hover:bg-brand-teal/5 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {mensajes.map((m, i) => (
                  <div
                    key={i}
                    className={
                      m.rol === 'usuario'
                        ? 'self-end max-w-[85%] rounded-tema bg-brand-teal text-brand-bg px-3 py-2 text-sm whitespace-pre-wrap break-words'
                        : 'self-start max-w-[85%] rounded-tema bg-brand-surface-2 text-brand-text px-3 py-2 text-sm whitespace-pre-wrap break-words'
                    }
                  >
                    <span className="sr-only">{m.rol === 'usuario' ? t('Tú:') : t('Asistente:')}{' '}</span>
                    {/* Siempre como texto: React lo escapa. Nunca dangerouslySetInnerHTML ni
                        Markdown a HTML, porque la respuesta del modelo puede traer HTML (XSS). */}
                    {m.texto}
                  </div>
                ))}

                {pensando && <p className="self-start text-sm text-brand-muted">{t('Pensando…')}</p>}
                {error && (
                  <p role="alert" className="text-sm text-brand-danger">{error}</p>
                )}
                <div ref={finRef} />
              </div>

              {/* Campo de texto */}
              <form onSubmit={alEnviar} className="flex items-end gap-2 border-t border-brand-border px-4 py-3">
                <textarea
                  ref={campoRef}
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={alTeclearCampo}
                  aria-label={t('Escribe tu pregunta')}
                  placeholder={t('Escribe tu pregunta')}
                  rows={2}
                  maxLength={MAX_TEXTO}
                  className="flex-1 resize-none rounded-tema border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:outline-none focus:border-brand-teal"
                />
                <button
                  type="submit"
                  disabled={pensando || texto.trim() === ''}
                  className="flex items-center gap-1.5 rounded-tema bg-brand-teal text-brand-bg px-3 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  <Send size={14} aria-hidden="true" />
                  {t('Enviar')}
                </button>
              </form>
            </>
          ) : (
            // Sin proveedor: solo administración ve esto (al resto no se le muestra el botón)
            <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 text-sm text-brand-text">
              <p className="font-semibold">{t('El asistente todavía no está activado.')}</p>
              <p className="text-brand-muted">
                <Trans texto={t('Para activarlo, define en las variables de entorno del servidor <1>ASISTENTE_PROVEEDOR</1> (openai, anthropic, gemini o demo) y <2>ASISTENTE_MODELO</2>; con un proveedor en la nube, también')} partes={[<code />, <code />]} />{' '}<Trans texto={t('<1>ASISTENTE_LLAVE</1>. Después vuelve a desplegar.')} partes={[<code />]} />
              </p>
              <p className="text-brand-muted">
                {t('Funciona con cualquier API compatible con OpenAI, con Anthropic, con Gemini o con un modelo propio en tu servidor (Ollama, LM Studio, vLLM). Los pasos están en el manual técnico (docs/manual-tecnico.md, sección «Asistente de IA»).')}
              </p>
              {aviso && (
                <p role="alert" className="rounded-tema border border-brand-warning/30 bg-brand-warning/10 px-3 py-2 text-xs">
                  {aviso}
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </>
  )
}
