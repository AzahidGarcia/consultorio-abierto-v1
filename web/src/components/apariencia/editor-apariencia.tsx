'use client'

// Editor de apariencia (Panel → Apariencia).
// A la izquierda se eligen tema, colores, fuentes, esquinas y secciones de
// inicio; a la derecha se ve una vista previa del sitio con esos cambios,
// antes de guardar. Al guardar, el sitio se actualiza en unos segundos.
// Las reglas (temas, fuentes, validación) viven en src/config/apariencia.ts.

import { useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, ExternalLink, AlertTriangle, CalendarCheck, MessageCircle } from 'lucide-react'
import {
  TEMAS, FUENTES, FUENTE_IDS, SECCIONES_INICIO, APARIENCIA_POR_DEFECTO,
  variablesApariencia, contraste,
  type Apariencia, type FuenteId, type Esquinas, type SeccionId,
} from '@/config/apariencia'
import { siteConfig } from '@/config/site'
import { NICHO, fraseInicioCorta } from '@/config/nichos'
import { useT } from '@/lib/idiomas/cliente'
import { Trans } from '@/lib/idiomas/trans'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

const COLORES: { clave: keyof Apariencia['colores']; etiqueta: Texto; ayuda: Texto }[] = [
  { clave: 'acento', etiqueta: marca('Acento'), ayuda: marca('Botones, enlaces y detalles') },
  { clave: 'texto', etiqueta: marca('Texto'), ayuda: marca('Títulos y texto principal') },
  { clave: 'fondo', etiqueta: marca('Fondo'), ayuda: marca('Fondo de las páginas') },
  { clave: 'superficie', etiqueta: marca('Tarjetas'), ayuda: marca('Fondo de tarjetas y paneles') },
  { clave: 'borde', etiqueta: marca('Bordes'), ayuda: marca('Líneas y separadores') },
  { clave: 'secundario', etiqueta: marca('Texto secundario'), ayuda: marca('Descripciones y notas') },
]

const ESQUINAS: { valor: Esquinas; etiqueta: Texto; radio: number }[] = [
  { valor: 'rectas', etiqueta: marca('Rectas'), radio: 4 },
  { valor: 'suaves', etiqueta: marca('Suaves'), radio: 10 },
  { valor: 'redondas', etiqueta: marca('Redondas'), radio: 20 },
]

const HEX = /^#[0-9a-fA-F]{6}$/

export function EditorApariencia({ inicial }: { inicial: Apariencia }) {
  const { t } = useT()
  const [guardada, setGuardada] = useState(inicial)
  const [a, setA] = useState(inicial)
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)
  const cambios = JSON.stringify(a) !== JSON.stringify(guardada)

  // Avisos de legibilidad (WCAG AA pide 4.5 a 1 para texto normal).
  // Solo se calculan con colores completos (#RRGGBB).
  const avisos = useMemo(() => {
    const c = a.colores
    if (Object.values(c).some(v => !HEX.test(v))) return []
    const lista: string[] = []
    if (contraste(c.texto, c.fondo) < 4.5 || contraste(c.texto, c.superficie) < 4.5)
      lista.push(t('El texto se lee poco sobre el fondo o las tarjetas. Aumenta la diferencia entre ellos.'))
    if (contraste(c.fondo, c.acento) < 4.5)
      lista.push(t('El texto de los botones se lee poco sobre el acento. Prueba un acento con más contraste.'))
    if (contraste(c.secundario, c.superficie) < 4.5)
      lista.push(t('El texto secundario se lee poco. Usa un tono con más contraste.'))
    return lista
  }, [a.colores, t])

  function cambiar(parcial: Partial<Apariencia>) {
    setMensaje(null)
    setA(prev => ({ ...prev, ...parcial }))
  }

  function aplicarTema(id: string) {
    const tema = TEMAS.find(item => item.id === id)
    // El tema cambia colores, fuentes y forma; las secciones de inicio se quedan como están
    if (tema) cambiar({ ...tema.apariencia, inicio: a.inicio })
  }

  function cambiarColor(clave: keyof Apariencia['colores'], valor: string) {
    cambiar({ colores: { ...a.colores, [clave]: valor } })
  }

  function moverSeccion(indice: number, paso: -1 | 1) {
    const inicio = [...a.inicio]
    const destino = indice + paso
    if (destino < 0 || destino >= inicio.length) return
    ;[inicio[indice], inicio[destino]] = [inicio[destino], inicio[indice]]
    cambiar({ inicio })
  }

  async function guardar() {
    if (Object.values(a.colores).some(c => !HEX.test(c))) {
      setMensaje({ tipo: 'error', texto: t('Revisa los colores: cada uno debe tener la forma #RRGGBB.') })
      return
    }
    setGuardando(true)
    try {
      const res = await fetch('/api/apariencia', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(a),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMensaje({ tipo: 'error', texto: datos.error ?? t('No se pudo guardar.') })
      } else {
        setGuardada(datos.apariencia)
        setA(datos.apariencia)
        setMensaje({ tipo: 'ok', texto: t('Apariencia guardada. El sitio se actualiza en unos segundos.') })
      }
    } catch {
      setMensaje({ tipo: 'error', texto: t('No se pudo guardar. Revisa tu conexión.') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-6 items-start">
      {/* ── Controles ─────────────────────────────────────── */}
      <div className="space-y-5 min-w-0">
        <Tarjeta titulo={t('Tema')} ayuda={t('Un punto de partida completo. Después puedes ajustar cada detalle.')}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TEMAS.map(item => {
              const activo = a.tema === item.id
              return (
                <button
                  key={item.id} type="button" onClick={() => aplicarTema(item.id)} aria-pressed={activo}
                  className={`text-left rounded-tema border p-3 transition-colors ${activo ? 'border-brand-teal ring-1 ring-brand-teal bg-brand-teal/5' : 'border-brand-border hover:border-brand-muted'}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-brand-text" style={{ fontFamily: `var(${FUENTES[item.apariencia.fuentes.titulos].variable})` }}>
                      {t(item.nombre)}
                    </span>
                    {activo && <Check size={16} className="text-brand-teal" aria-hidden />}
                  </span>
                  <span className="flex gap-1 my-2" aria-hidden>
                    {Object.values(item.apariencia.colores).map((c, i) => (
                      <span key={i} className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                  <span className="block text-xs text-brand-muted">{t(item.descripcion)}</span>
                </button>
              )
            })}
          </div>
        </Tarjeta>

        <Tarjeta titulo={t('Colores')} ayuda={t('Toca el cuadro para elegir un color, o escribe el código (#RRGGBB).')}>
          <div className="space-y-3">
            {COLORES.map(({ clave, etiqueta, ayuda }) => (
              <div key={clave} className="flex items-center gap-3">
                <input
                  type="color" value={HEX.test(a.colores[clave]) ? a.colores[clave] : '#000000'}
                  onChange={e => cambiarColor(clave, e.target.value.toUpperCase())}
                  aria-label={t('Color: {etiqueta}', { etiqueta: t(etiqueta) })}
                  className="w-10 h-10 rounded-md border border-brand-border cursor-pointer bg-brand-surface p-0.5 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <label htmlFor={`hex-${clave}`} className="block text-sm font-medium text-brand-text">{t(etiqueta)}</label>
                  <p className="text-xs text-brand-muted">{t(ayuda)}</p>
                </div>
                <input
                  id={`hex-${clave}`} value={a.colores[clave]} maxLength={7} spellCheck={false}
                  onChange={e => cambiarColor(clave, e.target.value.trim())}
                  className={`w-24 px-2 py-1.5 border rounded-md text-sm font-mono uppercase bg-brand-surface text-brand-text ${HEX.test(a.colores[clave]) ? 'border-brand-border' : 'border-brand-red bg-brand-red/5'}`}
                />
              </div>
            ))}
          </div>
          {avisos.length > 0 && (
            <ul className="mt-4 space-y-2" aria-live="polite">
              {avisos.map(item => (
                <li key={item} className="flex gap-2 text-xs text-brand-yellow bg-brand-yellow/10 border border-brand-yellow/30 rounded-md px-3 py-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden /> {item}
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo={t('Tipografía')} ayuda={t('Cada fuente se muestra con su propio estilo.')}>
          <div className="grid sm:grid-cols-2 gap-4">
            <SelectorFuente etiqueta={t('Fuente de títulos')} valor={a.fuentes.titulos} onChange={titulos => cambiar({ fuentes: { ...a.fuentes, titulos } })} />
            <SelectorFuente etiqueta={t('Fuente del texto')} valor={a.fuentes.texto} onChange={texto => cambiar({ fuentes: { ...a.fuentes, texto } })} />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-brand-text">
            <input type="checkbox" checked={a.titulosMayusculas} onChange={e => cambiar({ titulosMayusculas: e.target.checked })} className="w-4 h-4 accent-brand-teal" />
            {t('Títulos en mayúsculas')}
          </label>
        </Tarjeta>

        <Tarjeta titulo={t('Forma')}>
          <fieldset>
            <legend className="text-sm font-medium text-brand-text mb-2">{t('Esquinas de botones y tarjetas')}</legend>
            <div className="flex flex-wrap gap-2">
              {ESQUINAS.map(({ valor, etiqueta, radio }) => (
                <label key={valor} style={{ borderRadius: radio }}
                  className={`flex items-center gap-2 px-3 py-2 border text-sm cursor-pointer text-brand-text ${a.esquinas === valor ? 'border-brand-teal bg-brand-teal/5' : 'border-brand-border'}`}>
                  <input type="radio" name="esquinas" value={valor} checked={a.esquinas === valor} onChange={() => cambiar({ esquinas: valor })} className="accent-brand-teal" />
                  {t(etiqueta)}
                </label>
              ))}
            </div>
          </fieldset>
        </Tarjeta>

        <Tarjeta titulo={t('Secciones de inicio')} ayuda={t('Cambia el orden con las flechas y oculta las que no uses.')}>
          <ol className="space-y-2">
            {a.inicio.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 border border-brand-border rounded-md px-3 py-2 bg-brand-surface">
                <span className="w-6 text-xs text-brand-muted tabular-nums">{i + 1}.</span>
                <label className="flex-1 flex items-center gap-2 text-sm text-brand-text min-w-0">
                  <input type="checkbox" checked={s.visible} className="w-4 h-4 accent-brand-teal shrink-0"
                    onChange={e => cambiar({ inicio: a.inicio.map(x => x.id === s.id ? { ...x, visible: e.target.checked } : x) })}
                    aria-label={t('Mostrar {seccion}', { seccion: t(SECCIONES_INICIO[s.id]) })} />
                  <span className={`truncate ${s.visible ? '' : 'text-brand-muted line-through'}`}>{t(SECCIONES_INICIO[s.id])}</span>
                </label>
                <button type="button" onClick={() => moverSeccion(i, -1)} disabled={i === 0} aria-label={t('Subir {seccion}', { seccion: t(SECCIONES_INICIO[s.id]) })}
                  className="p-1.5 rounded-md text-brand-muted hover:bg-brand-surface-2 disabled:opacity-30"><ArrowUp size={16} /></button>
                <button type="button" onClick={() => moverSeccion(i, 1)} disabled={i === a.inicio.length - 1} aria-label={t('Bajar {seccion}', { seccion: t(SECCIONES_INICIO[s.id]) })}
                  className="p-1.5 rounded-md text-brand-muted hover:bg-brand-surface-2 disabled:opacity-30"><ArrowDown size={16} /></button>
              </li>
            ))}
          </ol>
        </Tarjeta>

        {/* Acciones */}
        <div className="sticky bottom-0 z-10 -mx-4 sm:mx-0 bg-brand-surface/95 backdrop-blur border-t sm:border border-brand-border sm:rounded-tema px-4 py-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={guardar} disabled={guardando || !cambios}
            className="bg-brand-teal text-brand-bg px-4 py-2 rounded-tema text-sm font-semibold hover:opacity-90 disabled:opacity-50">
            {guardando ? t('Guardando…') : t('Guardar cambios')}
          </button>
          <button type="button" onClick={() => { setA(guardada); setMensaje(null) }} disabled={!cambios || guardando}
            className="px-3 py-2 rounded-tema text-sm text-brand-text border border-brand-border hover:bg-brand-surface-2 disabled:opacity-50">
            {t('Deshacer cambios')}
          </button>
          <button type="button" onClick={() => cambiar({ ...APARIENCIA_POR_DEFECTO })} disabled={guardando}
            className="px-3 py-2 rounded-tema text-sm text-brand-text hover:bg-brand-surface-2">
            {t('Volver al tema original')}
          </button>
          <a href="/" target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm text-brand-teal hover:underline">
            {t('Ver sitio')}{' '}<ExternalLink size={14} aria-hidden />
          </a>
          {mensaje && (
            <p role={mensaje.tipo === 'error' ? 'alert' : 'status'} className={`w-full text-sm ${mensaje.tipo === 'ok' ? 'text-brand-green' : 'text-brand-red'}`}>
              {mensaje.texto}
            </p>
          )}
        </div>
      </div>

      {/* ── Vista previa ──────────────────────────────────── */}
      <div className="lg:sticky lg:top-6 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-2">
          {t('Vista previa')}{' '}{cambios && <span className="normal-case font-normal">{t('· sin guardar')}</span>}
        </p>
        <VistaPrevia a={a} />
      </div>
    </div>
  )
}

function Tarjeta({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <section className="bg-brand-surface border border-brand-border rounded-tema p-4 sm:p-5">
      <h2 className="font-semibold text-brand-text">{titulo}</h2>
      {ayuda ? <p className="text-xs text-brand-muted mt-0.5 mb-4">{ayuda}</p> : <div className="mb-4" />}
      {children}
    </section>
  )
}

function SelectorFuente({ etiqueta, valor, onChange }: { etiqueta: string; valor: FuenteId; onChange: (f: FuenteId) => void }) {
  const { t } = useT()
  const id = etiqueta.toLowerCase().replace(/\s+/g, '-')
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-brand-text mb-1">{etiqueta}</label>
      <select id={id} value={valor} onChange={e => onChange(e.target.value as FuenteId)}
        className="w-full px-3 py-2 border border-brand-border rounded-md text-sm bg-brand-surface text-brand-text">
        {FUENTE_IDS.map(f => <option key={f} value={f}>{FUENTES[f].nombre} · {t(FUENTES[f].estilo)}</option>)}
      </select>
      <p className="mt-2 text-2xl text-brand-text truncate" style={{ fontFamily: `var(${FUENTES[valor].variable})` }} aria-hidden>
        {t('Aa Bb 123')}
      </p>
    </div>
  )
}

// Mini sitio con las variables del tema aplicadas solo a este recuadro.
// Las clases bg-brand-*, text-brand-* leen esas variables, así que el
// recuadro se pinta con lo que se está editando, sin tocar el resto del panel.
function VistaPrevia({ a }: { a: Apariencia }) {
  const { t } = useT()
  const bloques: Record<SeccionId, ReactNode> = {
    hero: (
      <div className="px-5 py-8">
        <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-brand-teal mb-2">{t(NICHO.sitio.etiqueta)}</p>
        <p className="font-titulos text-2xl font-semibold leading-tight text-brand-text mb-2" style={{ textTransform: 'var(--titulos-transform)' as CSSProperties['textTransform'] }}>
          <Trans texto={t(fraseInicioCorta(NICHO))} partes={[<span className="texto-destacado" />]} />
        </p>
        <p className="text-xs text-brand-muted mb-4 line-clamp-2">{t(NICHO.sitio.heroTexto)}</p>
        <div className="flex gap-2">
          <span className="inline-flex items-center gap-1 bg-brand-teal text-brand-bg text-xs font-semibold px-3 py-2 rounded-tema">
            <MessageCircle size={12} aria-hidden />{' '}{t('Agendar')}
          </span>
          <span className="border border-brand-border text-brand-text text-xs font-semibold px-3 py-2 rounded-tema">{t('Conocer {profesionales}')}</span>
        </div>
      </div>
    ),
    mision: (
      <div className="px-5 py-5">
        <div className="bg-brand-surface border border-brand-border rounded-tema p-4">
          <p className="font-titulos text-base font-semibold text-brand-text mb-1">{t(NICHO.sitio.misionTitulo)}</p>
          <p className="text-xs text-brand-muted line-clamp-2">{t(NICHO.sitio.misionTexto)}</p>
        </div>
      </div>
    ),
    servicios: (
      <div className="px-5 py-5">
        <p className="font-titulos text-base font-semibold text-brand-text mb-3">{t('Áreas de atención')}</p>
        <div className="grid grid-cols-3 gap-2">
          {NICHO.sitio.servicios.slice(0, 3).map(s => (
            <div key={s.titulo} className="bg-brand-surface border border-brand-border rounded-tema p-2.5">
              <span className="block w-5 h-5 rounded-tema bg-brand-teal/15 mb-2" />
              <span className="font-titulos text-xs font-semibold text-brand-text line-clamp-1">{s.titulo}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    pasos: (
      <div className="px-5 py-5">
        <p className="font-titulos text-base font-semibold text-brand-text mb-3">{t('Cómo agendar')}</p>
        <div className="grid grid-cols-3 gap-2">
          {['01', '02', '03'].map(n => (
            <div key={n} className="bg-brand-surface border border-brand-border rounded-tema p-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-teal/10 text-brand-teal text-[10px] font-semibold">{n}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    donantes: siteConfig.donations.enabled ? (
      <div className="px-5 py-5">
        <div className="bg-brand-surface border border-brand-border rounded-tema p-4 flex items-center gap-3">
          <CalendarCheck size={18} className="text-brand-teal shrink-0" aria-hidden />
          <p className="text-xs text-brand-muted">{t('Sección de donativos')}</p>
        </div>
      </div>
    ) : null,
  }

  return (
    <div
      data-testid="vista-previa"
      className="rounded-tema border border-brand-border overflow-hidden shadow-sm bg-brand-bg text-brand-text font-sans"
      style={variablesApariencia(a) as CSSProperties}
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-brand-border bg-brand-bg">
        <span className="inline-flex items-center gap-2">
          <span className="w-6 h-6 rounded-tema bg-brand-teal text-brand-bg font-titulos text-xs font-semibold flex items-center justify-center">
            {siteConfig.name.trim().charAt(0).toUpperCase()}
          </span>
          <span className="font-titulos text-sm font-semibold">{siteConfig.name}</span>
        </span>
        <span className="hidden sm:flex gap-4 text-xs text-brand-text"><span>{t('{Profesionales}')}</span><span>{t('Contacto')}</span></span>
      </div>
      {a.inicio.filter(s => s.visible).map(s => <div key={s.id}>{bloques[s.id]}</div>)}
      {a.inicio.every(s => !s.visible) && (
        <p className="px-5 py-10 text-sm text-brand-muted text-center">{t('La página de inicio no tiene secciones visibles.')}</p>
      )}
    </div>
  )
}
