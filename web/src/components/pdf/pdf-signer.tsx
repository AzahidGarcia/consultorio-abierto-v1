'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Trash2, Loader2, Save, Pen, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { Trans } from '@/lib/idiomas/trans'

type Tool = 'pen' | 'eraser'
type PenColor = '#111111' | '#1e40af'

interface Props {
  documentId: string
  documentUrl: string
  documentTitle: string
}

export function PdfSigner({ documentId, documentUrl, documentTitle }: Props) {
  const { t } = useT()
  const router = useRouter()

  // PDF state
  const [pdfDoc, setPdfDoc] = React.useState<import('pdfjs-dist').PDFDocumentProxy | null>(null)
  const [totalPages, setTotalPages] = React.useState(0)
  const [currentPage, setCurrentPage] = React.useState(1)
  const [loading, setLoading] = React.useState(true)
  const [renderError, setRenderError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)

  // Drawing state
  const [tool, setTool] = React.useState<Tool>('pen')
  const [color, setColor] = React.useState<PenColor>('#111111')

  // Canvas refs
  const pdfCanvasRef = React.useRef<HTMLCanvasElement>(null)
  const drawCanvasRef = React.useRef<HTMLCanvasElement>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)

  // Per-page drawing snapshots (dataURL or null if untouched)
  const pageDrawings = React.useRef<Map<number, string>>(new Map())
  const modifiedPages = React.useRef<Set<number>>(new Set())

  // Drawing pointer state
  const isDrawing = React.useRef(false)
  const lastPt = React.useRef<{ x: number; y: number } | null>(null)

  // Load PDF
  React.useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setRenderError(null)
      try {
        const pdfjsLib = await import('pdfjs-dist')
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString()

        // Fetch PDF through our proxy to avoid CORS issues
        const bytes = await fetch(documentUrl).then((r) => r.arrayBuffer())
        if (cancelled) return

        const doc = await pdfjsLib.getDocument({ data: bytes }).promise
        if (cancelled) return

        setPdfDoc(doc)
        setTotalPages(doc.numPages)
        setCurrentPage(1)
      } catch (e) {
        if (!cancelled) setRenderError(t('No se pudo cargar el PDF. Verifica la URL del documento.'))
        console.error(e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [documentUrl])

  // Render current page
  React.useEffect(() => {
    if (!pdfDoc || loading) return
    let cancelled = false
    async function render() {
      const page = await pdfDoc!.getPage(currentPage)
      if (cancelled) return

      const pdfCanvas = pdfCanvasRef.current
      const drawCanvas = drawCanvasRef.current
      if (!pdfCanvas || !drawCanvas) return

      // Scale to fit container width (max 900px)
      const container = containerRef.current
      const containerWidth = container ? Math.min(container.clientWidth - 32, 900) : 700
      const viewport = page.getViewport({ scale: 1 })
      const scale = containerWidth / viewport.width
      const scaledViewport = page.getViewport({ scale })

      pdfCanvas.width = scaledViewport.width
      pdfCanvas.height = scaledViewport.height
      drawCanvas.width = scaledViewport.width
      drawCanvas.height = scaledViewport.height

      const ctx = pdfCanvas.getContext('2d')!
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await page.render({ canvasContext: ctx, canvas: pdfCanvas as any, viewport: scaledViewport }).promise
      if (cancelled) return

      // Restore drawing for this page
      const drawCtx = drawCanvas.getContext('2d')!
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height)
      const saved = pageDrawings.current.get(currentPage)
      if (saved) {
        const img = new Image()
        img.onload = () => drawCtx.drawImage(img, 0, 0)
        img.src = saved
      }
    }
    render()
    return () => { cancelled = true }
  }, [pdfDoc, currentPage, loading])

  // Save drawing before changing page
  const saveCurrentDrawing = React.useCallback(() => {
    const drawCanvas = drawCanvasRef.current
    if (!drawCanvas) return
    pageDrawings.current.set(currentPage, drawCanvas.toDataURL('image/png'))
  }, [currentPage])

  const goToPage = (n: number) => {
    saveCurrentDrawing()
    setCurrentPage(n)
  }

  // Canvas pointer events
  const getCanvasPoint = (e: React.PointerEvent): { x: number; y: number } => {
    const canvas = drawCanvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const sx = canvas.width / rect.width
    const sy = canvas.height / rect.height
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    isDrawing.current = true
    const pt = getCanvasPoint(e)
    lastPt.current = pt

    const ctx = drawCanvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
    modifiedPages.current.add(currentPage)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDrawing.current) return
    const pt = getCanvasPoint(e)
    const ctx = drawCanvasRef.current?.getContext('2d')
    if (!ctx) return

    if (tool === 'eraser') {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 14, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      const pressure = e.pressure > 0 ? e.pressure : 0.5
      ctx.lineWidth = Math.max(1, pressure * 4)
      ctx.strokeStyle = color
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineTo(pt.x, pt.y)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(pt.x, pt.y)
    }
    lastPt.current = pt
  }

  const onPointerUp = () => {
    isDrawing.current = false
    lastPt.current = null
    // Snap drawing into snapshot after each stroke
    const drawCanvas = drawCanvasRef.current
    if (drawCanvas) {
      pageDrawings.current.set(currentPage, drawCanvas.toDataURL('image/png'))
    }
  }

  const clearPage = () => {
    const drawCanvas = drawCanvasRef.current
    if (!drawCanvas) return
    const ctx = drawCanvas.getContext('2d')!
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height)
    pageDrawings.current.delete(currentPage)
    modifiedPages.current.delete(currentPage)
  }

  const handleSave = async () => {
    saveCurrentDrawing()
    setSaving(true)
    try {
      const { PDFDocument } = await import('pdf-lib')

      // Load original PDF bytes
      const pdfBytes = await fetch(documentUrl).then((r) => r.arrayBuffer())
      const pdfLibDoc = await PDFDocument.load(pdfBytes)

      // Embed drawings on modified pages
      const pdfCanvas = pdfCanvasRef.current!
      for (const pageNum of modifiedPages.current) {
        const snapshot = pageDrawings.current.get(pageNum)
        if (!snapshot) continue

        // Render page to temporary canvas to get exact dimensions
        const page = await pdfDoc!.getPage(pageNum)
        const viewport = page.getViewport({ scale: 2 })
        const tmpCanvas = document.createElement('canvas')
        tmpCanvas.width = viewport.width
        tmpCanvas.height = viewport.height
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await page.render({ canvasContext: tmpCanvas.getContext('2d')!, canvas: tmpCanvas as any, viewport }).promise

        // Draw annotations on top (scaled)
        const annImg = new Image()
        await new Promise<void>((res) => { annImg.onload = () => res(); annImg.src = snapshot })
        tmpCanvas.getContext('2d')!.drawImage(annImg, 0, 0, tmpCanvas.width, tmpCanvas.height)

        // Embed as PNG
        const pngBytes = await new Promise<Uint8Array<ArrayBuffer>>((res) =>
          tmpCanvas.toBlob(
            (blob) => blob!.arrayBuffer().then((ab) => res(new Uint8Array(ab as ArrayBuffer))),
            'image/png',
          )
        )
        const pngImage = await pdfLibDoc.embedPng(pngBytes)
        const pdfPage = pdfLibDoc.getPage(pageNum - 1)
        const { width, height } = pdfPage.getSize()
        pdfPage.drawImage(pngImage, { x: 0, y: 0, width, height })
      }

      const savedBytes = await pdfLibDoc.save()
      const blob = new Blob([savedBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      const fd = new FormData()
      fd.append('file', blob, 'firmado.pdf')

      const res = await fetch(`/api/therapist-documents/${documentId}/sign`, {
        method: 'POST',
        body: fd,
      })

      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo guardar el documento.'))
        return
      }

      toast.success(t('Documento firmado y guardado correctamente.'))
      router.push('/terapeuta/documentos')
      router.refresh()
    } catch (e) {
      console.error(e)
      toast.error(t('Error al procesar el PDF.'))
    } finally {
      setSaving(false)
    }

    void pdfCanvasRef
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-brand-muted">
        <Loader2 size={32} className="animate-spin text-brand-teal" />
        <p className="text-sm">{t('Cargando PDF…')}</p>
      </div>
    )
  }

  if (renderError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-brand-muted">
        <p className="text-sm text-brand-red">{renderError}</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-3 bg-brand-surface border border-brand-border rounded-xl sticky top-0 z-10">
        <p className="text-sm font-medium text-brand-text flex-1 truncate min-w-0">{documentTitle}</p>

        {/* Tools */}
        <div className="flex items-center gap-1 p-1 bg-brand-bg rounded-lg border border-brand-border">
          <ToolBtn active={tool === 'pen' && color === '#111111'} onClick={() => { setTool('pen'); setColor('#111111') }}>
            <Pen size={15} />
            <span className="text-xs hidden sm:inline">{t('Negro')}</span>
          </ToolBtn>
          <ToolBtn active={tool === 'pen' && color === '#1e40af'} onClick={() => { setTool('pen'); setColor('#1e40af') }}>
            <Pen size={15} className="text-blue-500" />
            <span className="text-xs hidden sm:inline">{t('Azul')}</span>
          </ToolBtn>
          <ToolBtn active={tool === 'eraser'} onClick={() => setTool('eraser')}>
            <Eraser size={15} />
            <span className="text-xs hidden sm:inline">{t('Borrar')}</span>
          </ToolBtn>
        </div>

        <Button variant="outline" size="sm" onClick={clearPage} leftIcon={<Trash2 size={14} />}>
          {t('Limpiar página')}
        </Button>

        <Button size="sm" onClick={handleSave} loading={saving} leftIcon={<Save size={14} />}>
          {t('Guardar firmado')}
        </Button>
      </div>

      {/* Canvas area */}
      <div className="flex flex-col items-center gap-2">
        <div className="relative select-none rounded-lg overflow-hidden shadow-lg border border-brand-border"
          style={{ touchAction: 'none' }}>
          {/* PDF render layer */}
          <canvas ref={pdfCanvasRef} className="block" />
          {/* Drawing layer */}
          <canvas
            ref={drawCanvasRef}
            className="absolute inset-0 cursor-crosshair"
            style={{ touchAction: 'none' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          />
        </div>

        {/* Page navigation */}
        {totalPages > 1 && (
          <div className="flex items-center gap-3 py-2">
            <Button variant="outline" size="icon"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}>
              <ChevronLeft size={16} />
            </Button>
            <span className="text-sm text-brand-muted">
              <Trans texto={t('Página <1>{currentPage}</1> de {totalPages}', { currentPage, totalPages })} partes={[<span className="font-medium text-brand-text" />]} /></span>
            <Button variant="outline" size="icon"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(currentPage + 1)}>
              <ChevronRight size={16} />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function ToolBtn({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm transition-colors ${
        active
          ? 'bg-brand-teal text-brand-bg'
          : 'text-brand-muted hover:text-brand-text hover:bg-brand-surface-2'
      }`}
    >
      {children}
    </button>
  )
}
