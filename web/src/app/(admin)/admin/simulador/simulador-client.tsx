'use client'

import * as React from 'react'
import { Send, Trash2 } from 'lucide-react'
import { Input, Textarea } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/idiomas/cliente'

interface Message {
  id: string
  direction: 'in' | 'out'
  text: string
  at: string
}

interface Props {
  botUrl: string
  defaultPhone: string
}

export function SimuladorClient({ botUrl, defaultPhone }: Props) {
  const { t, formatDateTime } = useT()
  const [phone, setPhone] = React.useState(defaultPhone)
  const [text, setText] = React.useState('')
  const [messages, setMessages] = React.useState<Message[]>([])
  const [loading, setLoading] = React.useState(false)
  const scrollRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 999999, behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!text.trim() || !phone.trim()) {
      toast.error(t('Faltan datos.'))
      return
    }
    if (!botUrl) {
      toast.error(t('Variable NEXT_PUBLIC_BOT_URL no configurada.'))
      return
    }
    const out: Message = {
      id: crypto.randomUUID(),
      direction: 'out',
      text,
      at: new Date().toISOString(),
    }
    setMessages((m) => [...m, out])
    setText('')
    setLoading(true)
    try {
      const res = await fetch('/api/simulador', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, message: out.text }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('El bot no respondió.'))
        return
      }
      const json = await res.json()
      const reply = json?.reply || json?.message || JSON.stringify(json)
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          direction: 'in',
          text: String(reply),
          at: new Date().toISOString(),
        },
      ])
    } catch {
      toast.error(t('Error de red al simulador.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr] stagger-list">
      <Card className="card-lift border border-brand-border">
        <CardContent className="p-5 flex flex-col gap-3">
          <Input
            label={t('Teléfono simulado')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+525500000000"
          />
          <Textarea
            label={t('Mensaje')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={t('Hola, quiero agendar una {sesion}')}
          />
          <div className="flex gap-2">
            <Button
              fullWidth
              leftIcon={<Send size={16} />}
              loading={loading}
              onClick={send}
            >
              {t('Enviar al bot')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setMessages([])}
              leftIcon={<Trash2 size={16} />}
            >
              {t('Limpiar')}
            </Button>
          </div>
          <p className="text-xs text-brand-muted">
            {t('El simulador envía un POST a {url} usando el token configurado en el servidor.', { url: botUrl || 'NEXT_PUBLIC_BOT_URL' })}
          </p>
        </CardContent>
      </Card>

      <Card className="card-lift border border-brand-border">
        <CardContent className="p-0">
          <div className="border-b border-brand-border px-5 py-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-green badge-dot-ping" />
            <span className="text-sm font-medium">{t('Chat con {phone}', { phone })}</span>
          </div>
          <div
            ref={scrollRef}
            className="h-[28rem] overflow-y-auto px-4 py-4 bg-brand-bg space-y-2"
          >
            {messages.length === 0 ? (
              <p className="text-center text-sm text-brand-muted mt-20">
                {t('Sin mensajes aún. Envía uno para empezar.')}
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'flex',
                    m.direction === 'out' ? 'justify-end' : 'justify-start',
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm',
                      m.direction === 'out'
                        ? 'bg-brand-teal text-brand-bg rounded-br-md'
                        : 'bg-brand-surface-2 text-brand-text rounded-bl-md',
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    <p
                      className={cn(
                        'mt-1 text-[10px]',
                        m.direction === 'out'
                          ? 'text-brand-bg/70'
                          : 'text-brand-muted',
                      )}
                    >
                      {formatDateTime(m.at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
