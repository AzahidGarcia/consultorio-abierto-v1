'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, Pencil, KeyRound, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
} from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { ROLE_LABEL } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { Trans } from '@/lib/idiomas/trans'
import type { Texto } from '@/lib/idiomas/nucleo'
import { traducirOpciones, IDIOMAS } from '@/lib/idiomas/nucleo'
import type { Idiomas } from '@/lib/idiomas/catalogos'

type Role = 'superadmin' | 'admin' | 'readonly' | 'calendar'

interface UserRow {
  user_id: string
  full_name: string
  username: string
  email: string
  phone: string | null
  role: Role
  is_active: boolean
  /** Idioma de la cuenta; null = sin elegir (usa el idioma general). */
  idioma: string | null
  last_seen_at: string | null
}

/**
 * Opciones del campo Idioma. Cada idioma con su nombre en su propio idioma
 * (como el selector), así quien no lee el idioma actual igual reconoce el suyo.
 * '' = sin elegir: se guarda null y la persona ve el idioma general.
 */
function opcionesIdioma(t: Idiomas['t']) {
  return [
    { value: '', label: t('Sin elegir (usa el general)') },
    ...Object.entries(IDIOMAS).map(([id, nombre]) => ({ value: id, label: nombre })),
  ]
}

const ROLE_OPTIONS = [
  { value: 'superadmin', label: ROLE_LABEL.superadmin },
  { value: 'admin', label: ROLE_LABEL.admin_display },
  { value: 'readonly', label: ROLE_LABEL.readonly },
  { value: 'calendar', label: ROLE_LABEL.calendar },
]

const ROLE_LABELS: Record<Role, Texto> = {
  superadmin: ROLE_LABEL.superadmin,
  admin: ROLE_LABEL.admin,
  readonly: ROLE_LABEL.readonly,
  calendar: ROLE_LABEL.calendar,
}

export function UsersClient({ initialUsers }: { initialUsers: UserRow[] }) {
  const { t, formatDateTime } = useT()
  const [users, setUsers] = React.useState(initialUsers)
  const [addOpen, setAddOpen] = React.useState(false)
  const [editUser, setEditUser] = React.useState<UserRow | null>(null)
  const [pwUser, setPwUser] = React.useState<UserRow | null>(null)
  const [deleteUser, setDeleteUser] = React.useState<UserRow | null>(null)
  const router = useRouter()

  const handleToggleActive = async (u: UserRow) => {
    const next = !u.is_active
    if (!confirm(next ? t('¿Activar la cuenta de {nombre}?', { nombre: u.full_name }) : t('¿Desactivar la cuenta de {nombre}?', { nombre: u.full_name }))) return
    try {
      const res = await fetch(`/api/users/${u.user_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: next }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo actualizar.'))
        return
      }
      setUsers((prev) => prev.map((x) => x.user_id === u.user_id ? { ...x, is_active: next } : x))
      toast.success(next ? t('Usuario activado.') : t('Usuario desactivado.'))
    } catch {
      toast.error(t('Error de red.'))
    }
  }

  const onUserAdded = (newUser: UserRow) => {
    setUsers((prev) => [newUser, ...prev])
    setAddOpen(false)
  }

  const onUserEdited = (updated: Partial<UserRow>) => {
    setUsers((prev) => prev.map((x) => x.user_id === updated.user_id ? { ...x, ...updated } : x))
    setEditUser(null)
  }

  const onUserDeleted = (userId: string) => {
    setUsers((prev) => prev.filter((x) => x.user_id !== userId))
    setDeleteUser(null)
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)} leftIcon={<UserPlus size={16} />}>
          {t('Añadir usuario')}
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Nombre')}</TableHead>
            <TableHead>{t('Usuario')}</TableHead>
            <TableHead>{t('Correo / Teléfono')}</TableHead>
            <TableHead>{t('Rol')}</TableHead>
            <TableHead>{t('Estado')}</TableHead>
            <TableHead>{t('Último acceso')}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.length === 0 ? (
            <TableEmpty colSpan={7} message={t('No hay usuarios registrados.')} />
          ) : (
            users.map((u) => (
              <TableRow key={u.user_id}>
                <TableCell className="font-medium text-brand-text">{u.full_name}</TableCell>
                <TableCell className="text-brand-muted font-mono text-xs">@{u.username}</TableCell>
                <TableCell className="text-brand-muted text-sm">
                  <div>{u.email}</div>
                  {u.phone && <div className="text-xs opacity-70">{u.phone}</div>}
                </TableCell>
                <TableCell>
                  <Badge variant="default">{t(ROLE_LABELS[u.role])}</Badge>
                </TableCell>
                <TableCell>
                  <button
                    onClick={() => handleToggleActive(u)}
                    className="transition-opacity hover:opacity-70"
                    title={u.is_active ? t('Clic para desactivar') : t('Clic para activar')}
                  >
                    {u.is_active
                      ? <Badge variant="success">{t('Activo')}</Badge>
                      : <Badge variant="danger">{t('Inactivo')}</Badge>
                    }
                  </button>
                </TableCell>
                <TableCell className="text-brand-muted text-sm">
                  {u.last_seen_at ? formatDateTime(u.last_seen_at) : '—'}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditUser(u)}
                      title={t('Editar')}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPwUser(u)}
                      title={t('Cambiar contraseña')}
                    >
                      <KeyRound size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-brand-red hover:text-brand-red"
                      onClick={() => setDeleteUser(u)}
                      title={t('Eliminar')}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <AddUserModal open={addOpen} onClose={() => setAddOpen(false)} onAdded={onUserAdded} />
      {editUser && (
        <EditUserModal user={editUser} onClose={() => setEditUser(null)} onSaved={onUserEdited} />
      )}
      {pwUser && (
        <ChangePasswordModal user={pwUser} onClose={() => setPwUser(null)} />
      )}
      {deleteUser && (
        <DeleteUserModal user={deleteUser} onClose={() => setDeleteUser(null)} onDeleted={onUserDeleted} />
      )}
    </div>
  )
}

// ─── Add User Modal ───────────────────────────────────────────────────────────

function AddUserModal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: (u: UserRow) => void
}) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)
  const [form, setForm] = React.useState({
    full_name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    role: 'admin' as Role,
    is_active: true,
    idioma: '',
  })

  React.useEffect(() => {
    if (open) setForm({ full_name: '', username: '', email: '', phone: '', password: '', role: 'admin', is_active: true, idioma: '' })
  }, [open])

  const set = (k: string, v: unknown) => setForm((s) => ({ ...s, [k]: v }))

  const normalizeUsername = (v: string) =>
    v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_.-]/g, '')

  const submit = async () => {
    if (!form.full_name || !form.username || !form.email || !form.phone || !form.password) {
      toast.error(t('Todos los campos son obligatorios.'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, idioma: form.idioma || null }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(j?.error || t('No se pudo crear el usuario.')); return }
      onAdded({
        user_id: j.user_id,
        full_name: form.full_name,
        username: form.username.toLowerCase(),
        email: form.email.toLowerCase(),
        phone: form.phone || null,
        role: form.role,
        is_active: form.is_active,
        idioma: form.idioma || null,
        last_seen_at: null,
      })
      toast.success(t('Usuario creado correctamente.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Añadir usuario')}</ModalTitle>
          <ModalDescription>{t('Crea un nuevo perfil de acceso al sistema.')}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input label={t('Nombre completo')} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
            <Input
              label={t('Nombre de usuario')}
              value={form.username}
              onChange={(e) => set('username', normalizeUsername(e.target.value))}
              placeholder={t('sin espacios ni mayúsculas (acentos se normalizan automáticamente)')}
            />
            <Input label={t('Correo electrónico')} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            <Input label={t('Teléfono')} type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            <Input
              label={t('Contraseña temporal')}
              type="password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder={t('mínimo 8 caracteres')}
            />
            <SelectField
              label={t('Rol')}
              value={form.role}
              onValueChange={(v) => set('role', v)}
              options={traducirOpciones(t, ROLE_OPTIONS)}
            />
            <SelectField
              label={t('Estado')}
              value={form.is_active ? 'true' : 'false'}
              onValueChange={(v) => set('is_active', v === 'true')}
              options={[{ value: 'true', label: t('Activo') }, { value: 'false', label: t('Inactivo') }]}
            />
            <SelectField
              label={t('Idioma')}
              value={form.idioma}
              onValueChange={(v) => set('idioma', v)}
              options={opcionesIdioma(t)}
              helper={t('Así entra desde el primer día en su idioma. Después puede cambiarlo con el selector de idioma.')}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading}>{t('Crear usuario')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

// ─── Edit User Modal ──────────────────────────────────────────────────────────

function EditUserModal({
  user,
  onClose,
  onSaved,
}: {
  user: UserRow
  onClose: () => void
  onSaved: (updated: Partial<UserRow>) => void
}) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)
  const [form, setForm] = React.useState({
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    is_active: user.is_active,
    idioma: user.idioma ?? '',
  })

  const set = (k: string, v: unknown) => setForm((s) => ({ ...s, [k]: v }))

  const submit = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone || null,
          role: form.role,
          is_active: form.is_active,
          idioma: form.idioma || null,
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo actualizar.'))
        return
      }
      onSaved({ user_id: user.user_id, full_name: form.full_name, email: form.email, phone: form.phone || null, role: form.role, is_active: form.is_active, idioma: form.idioma || null })
      toast.success(t('Usuario actualizado.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Editar usuario')}</ModalTitle>
          <ModalDescription>{user.full_name} — @{user.username}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input label={t('Nombre completo')} type="text" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
            <Input label={t('Correo electrónico')} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            <Input label={t('Teléfono')} type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            <SelectField
              label={t('Rol')}
              value={form.role}
              onValueChange={(v) => set('role', v)}
              options={traducirOpciones(t, ROLE_OPTIONS)}
            />
            <SelectField
              label={t('Estado')}
              value={form.is_active ? 'true' : 'false'}
              onValueChange={(v) => set('is_active', v === 'true')}
              options={[{ value: 'true', label: t('Activo') }, { value: 'false', label: t('Inactivo') }]}
            />
            <SelectField
              label={t('Idioma')}
              value={form.idioma}
              onValueChange={(v) => set('idioma', v)}
              options={opcionesIdioma(t)}
              helper={t('Si tiene una sesión abierta, el cambio le llega en máximo 10 minutos.')}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading}>{t('Guardar cambios')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

// ─── Change Password Modal ────────────────────────────────────────────────────

function ChangePasswordModal({
  user,
  onClose,
}: {
  user: UserRow
  onClose: () => void
}) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')

  const submit = async () => {
    if (password.length < 8) { toast.error(t('Mínimo 8 caracteres.')); return }
    if (password !== confirm) { toast.error(t('Las contraseñas no coinciden.')); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo cambiar la contraseña.'))
        return
      }
      toast.success(t('Contraseña actualizada. El usuario deberá cambiarla al ingresar.'))
      onClose()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  // Para quien perdió el celular con su app autenticadora.
  const quitarDosPasos = async () => {
    if (!window.confirm(t('¿Quitar la verificación en dos pasos de {nombre}? Podrá volver a activarla en Seguridad.', { nombre: user.full_name }))) return
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}/mfa`, { method: 'DELETE' })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(j?.error || t('No se pudo quitar.')); return }
      toast.success(j?.quitados ? t('Verificación en dos pasos quitada.') : t('Esta cuenta no tenía verificación en dos pasos.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Cambiar contraseña')}</ModalTitle>
          <ModalDescription>{user.full_name} — @{user.username}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input
              label={t('Nueva contraseña')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('mínimo 8 caracteres')}
            />
            <Input
              label={t('Confirmar contraseña')}
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t('repite la contraseña')}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={quitarDosPasos} disabled={loading}>{t('Quitar verificación en dos pasos')}</Button>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading}>{t('Cambiar contraseña')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

// ─── Delete User Modal ────────────────────────────────────────────────────────

function DeleteUserModal({
  user,
  onClose,
  onDeleted,
}: {
  user: UserRow
  onClose: () => void
  onDeleted: (userId: string) => void
}) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)

  const confirm = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}`, { method: 'DELETE' })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo eliminar el usuario.'))
        return
      }
      onDeleted(user.user_id)
      toast.success(t('Usuario eliminado.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Eliminar usuario')}</ModalTitle>
          <ModalDescription>{t('Esta acción no se puede deshacer.')}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <p className="text-sm text-brand-muted">
            <Trans texto={t('¿Estás seguro de que deseas eliminar a <1>{nombre}</1> (@{username})? Se borrarán sus datos de acceso permanentemente.', { nombre: user.full_name, username: user.username })} partes={[<span className="font-medium text-brand-text" />]} />
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button variant="danger" onClick={confirm} loading={loading} leftIcon={<Trash2 size={14} />}>
            {t('Eliminar usuario')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
