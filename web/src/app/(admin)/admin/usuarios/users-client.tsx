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
import { formatDateTime } from '@/lib/utils'
import { ROLE_LABEL, ACTION, ERROR } from '@/lib/labels'

type Role = 'superadmin' | 'admin' | 'readonly' | 'calendar'

interface UserRow {
  user_id: string
  full_name: string
  username: string
  email: string
  phone: string | null
  role: Role
  is_active: boolean
  last_seen_at: string | null
}

const ROLE_OPTIONS = [
  { value: 'superadmin', label: ROLE_LABEL.superadmin },
  { value: 'admin', label: ROLE_LABEL.admin_display },
  { value: 'readonly', label: ROLE_LABEL.readonly },
  { value: 'calendar', label: ROLE_LABEL.calendar },
]

const ROLE_LABELS: Record<Role, string> = {
  superadmin: ROLE_LABEL.superadmin,
  admin: ROLE_LABEL.admin,
  readonly: ROLE_LABEL.readonly,
  calendar: ROLE_LABEL.calendar,
}

export function UsersClient({ initialUsers }: { initialUsers: UserRow[] }) {
  const [users, setUsers] = React.useState(initialUsers)
  const [addOpen, setAddOpen] = React.useState(false)
  const [editUser, setEditUser] = React.useState<UserRow | null>(null)
  const [pwUser, setPwUser] = React.useState<UserRow | null>(null)
  const [deleteUser, setDeleteUser] = React.useState<UserRow | null>(null)
  const router = useRouter()

  const handleToggleActive = async (u: UserRow) => {
    const next = !u.is_active
    const label = next ? 'activar' : 'desactivar'
    if (!confirm(`¿${label.charAt(0).toUpperCase() + label.slice(1)} la cuenta de ${u.full_name}?`)) return
    try {
      const res = await fetch(`/api/users/${u.user_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: next }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || 'No se pudo actualizar.')
        return
      }
      setUsers((prev) => prev.map((x) => x.user_id === u.user_id ? { ...x, is_active: next } : x))
      toast.success(next ? 'Usuario activado.' : 'Usuario desactivado.')
    } catch {
      toast.error('Error de red.')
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
          Añadir usuario
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Correo / Teléfono</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Último acceso</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.length === 0 ? (
            <TableEmpty colSpan={7} message="No hay usuarios registrados." />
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
                  <Badge variant="default">{ROLE_LABELS[u.role]}</Badge>
                </TableCell>
                <TableCell>
                  <button
                    onClick={() => handleToggleActive(u)}
                    className="transition-opacity hover:opacity-70"
                    title={u.is_active ? 'Clic para desactivar' : 'Clic para activar'}
                  >
                    {u.is_active
                      ? <Badge variant="success">Activo</Badge>
                      : <Badge variant="danger">Inactivo</Badge>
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
                      title="Editar"
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPwUser(u)}
                      title="Cambiar contraseña"
                    >
                      <KeyRound size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-brand-red hover:text-brand-red"
                      onClick={() => setDeleteUser(u)}
                      title="Eliminar"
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
  const [loading, setLoading] = React.useState(false)
  const [form, setForm] = React.useState({
    full_name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    role: 'admin' as Role,
    is_active: true,
  })

  React.useEffect(() => {
    if (open) setForm({ full_name: '', username: '', email: '', phone: '', password: '', role: 'admin', is_active: true })
  }, [open])

  const set = (k: string, v: unknown) => setForm((s) => ({ ...s, [k]: v }))

  const normalizeUsername = (v: string) =>
    v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_.-]/g, '')

  const submit = async () => {
    if (!form.full_name || !form.username || !form.email || !form.phone || !form.password) {
      toast.error('Todos los campos son obligatorios.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(j?.error || 'No se pudo crear el usuario.'); return }
      onAdded({
        user_id: j.user_id,
        full_name: form.full_name,
        username: form.username.toLowerCase(),
        email: form.email.toLowerCase(),
        phone: form.phone || null,
        role: form.role,
        is_active: form.is_active,
        last_seen_at: null,
      })
      toast.success('Usuario creado correctamente.')
    } catch {
      toast.error('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Añadir usuario</ModalTitle>
          <ModalDescription>Crea un nuevo perfil de acceso al sistema.</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input label="Nombre completo" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
            <Input
              label="Nombre de usuario"
              value={form.username}
              onChange={(e) => set('username', normalizeUsername(e.target.value))}
              placeholder="sin espacios ni mayúsculas (acentos se normalizan automáticamente)"
            />
            <Input label="Correo electrónico" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            <Input label="Teléfono" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            <Input
              label="Contraseña temporal"
              type="password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder="mínimo 8 caracteres"
            />
            <SelectField
              label="Rol"
              value={form.role}
              onValueChange={(v) => set('role', v)}
              options={ROLE_OPTIONS}
            />
            <SelectField
              label="Estado"
              value={form.is_active ? 'true' : 'false'}
              onValueChange={(v) => set('is_active', v === 'true')}
              options={[{ value: 'true', label: 'Activo' }, { value: 'false', label: 'Inactivo' }]}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button onClick={submit} loading={loading}>Crear usuario</Button>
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
  const [loading, setLoading] = React.useState(false)
  const [form, setForm] = React.useState({
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    is_active: user.is_active,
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
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || 'No se pudo actualizar.')
        return
      }
      onSaved({ user_id: user.user_id, full_name: form.full_name, email: form.email, phone: form.phone || null, role: form.role, is_active: form.is_active })
      toast.success('Usuario actualizado.')
    } catch {
      toast.error('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Editar usuario</ModalTitle>
          <ModalDescription>{user.full_name} — @{user.username}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input label="Nombre completo" type="text" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
            <Input label="Correo electrónico" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            <Input label="Teléfono" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            <SelectField
              label="Rol"
              value={form.role}
              onValueChange={(v) => set('role', v)}
              options={ROLE_OPTIONS}
            />
            <SelectField
              label="Estado"
              value={form.is_active ? 'true' : 'false'}
              onValueChange={(v) => set('is_active', v === 'true')}
              options={[{ value: 'true', label: 'Activo' }, { value: 'false', label: 'Inactivo' }]}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button onClick={submit} loading={loading}>Guardar cambios</Button>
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
  const [loading, setLoading] = React.useState(false)
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')

  const submit = async () => {
    if (password.length < 8) { toast.error('Mínimo 8 caracteres.'); return }
    if (password !== confirm) { toast.error('Las contraseñas no coinciden.'); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || 'No se pudo cambiar la contraseña.')
        return
      }
      toast.success('Contraseña actualizada. El usuario deberá cambiarla al ingresar.')
      onClose()
    } catch {
      toast.error('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  // Para quien perdió el celular con su app autenticadora.
  const quitarDosPasos = async () => {
    if (!window.confirm(`¿Quitar la verificación en dos pasos de ${user.full_name}? Podrá volver a activarla en Seguridad.`)) return
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}/mfa`, { method: 'DELETE' })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(j?.error || 'No se pudo quitar.'); return }
      toast.success(j?.quitados ? 'Verificación en dos pasos quitada.' : 'Esta cuenta no tenía verificación en dos pasos.')
    } catch {
      toast.error('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Cambiar contraseña</ModalTitle>
          <ModalDescription>{user.full_name} — @{user.username}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input
              label="Nueva contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mínimo 8 caracteres"
            />
            <Input
              label="Confirmar contraseña"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="repite la contraseña"
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={quitarDosPasos} disabled={loading}>Quitar verificación en dos pasos</Button>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button onClick={submit} loading={loading}>Cambiar contraseña</Button>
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
  const [loading, setLoading] = React.useState(false)

  const confirm = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/users/${user.user_id}`, { method: 'DELETE' })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || 'No se pudo eliminar el usuario.')
        return
      }
      onDeleted(user.user_id)
      toast.success('Usuario eliminado.')
    } catch {
      toast.error('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Eliminar usuario</ModalTitle>
          <ModalDescription>Esta acción no se puede deshacer.</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <p className="text-sm text-brand-muted">
            ¿Estás seguro de que deseas eliminar a <span className="font-medium text-brand-text">{user.full_name}</span> (@{user.username})?
            Se borrarán sus datos de acceso permanentemente.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="danger" onClick={confirm} loading={loading} leftIcon={<Trash2 size={14} />}>
            Eliminar usuario
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
