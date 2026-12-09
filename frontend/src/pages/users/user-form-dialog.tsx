import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ApiError,
  createUser,
  updateUser,
  type User,
  type UserPayload,
  type UserType,
} from '@/lib/api'

interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user?: User
  onSaved: (message: string) => void
}

export function UserFormDialog({ open, onOpenChange, user, onSaved }: UserFormDialogProps) {
  const queryClient = useQueryClient()
  const isEditing = user !== undefined

  const [nombre, setNombre] = useState(user?.nombre ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [tipo, setTipo] = useState<UserType>(user?.tipo ?? 'admin')
  const [password, setPassword] = useState('')
  const [isActive, setIsActive] = useState(user?.is_active ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: UserPayload) =>
      isEditing && user ? updateUser(user.id, payload) : createUser(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      onOpenChange(false)
      onSaved(isEditing ? 'Usuario actualizado.' : 'Usuario creado.')
    },
    onError: (err) => {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar el usuario. Inténtalo de nuevo.',
      )
    },
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const payload: UserPayload = { email, nombre, is_active: isActive }
    if (!isEditing) {
      payload.tipo = tipo
      if (tipo === 'admin') payload.password = password
    }

    await mutation.mutateAsync(payload).catch(() => undefined)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Actualiza los datos del usuario. La contraseña se cambia desde la acción de restablecimiento.'
              : 'Crea un administrador con acceso al panel o un cliente sin acceso.'}
          </DialogDescription>
        </DialogHeader>

        <form id="user-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="user-nombre">Nombre</Label>
            <Input
              id="user-nombre"
              autoComplete="name"
              required
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="user-email">Correo electrónico</Label>
            <Input
              id="user-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          {isEditing ? (
            <div className="space-y-2">
              <span className="text-sm font-medium">Tipo</span>
              <p className="text-sm text-muted-foreground">
                {tipo === 'admin' ? 'Administrador (accede al panel)' : 'Cliente (sin acceso)'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="user-tipo">Tipo de usuario</Label>
              <select
                id="user-tipo"
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                value={tipo}
                onChange={(event) => setTipo(event.target.value as UserType)}
              >
                <option value="admin">Administrador (accede al panel)</option>
                <option value="cliente">Cliente (sin acceso)</option>
              </select>
            </div>
          )}

          {!isEditing && tipo === 'admin' && (
            <div className="space-y-2">
              <Label htmlFor="user-password">Contraseña temporal</Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Mínimo 8 caracteres. El usuario podrá cambiarla después.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              id="user-active"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <Label htmlFor="user-active">Cuenta activa</Label>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
