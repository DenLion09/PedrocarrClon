import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw, Search } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/lib/auth-context'
import { ApiError, listUsers, updateUser, type User, type UserType } from '@/lib/api'

import { ResetPasswordDialog } from './reset-password-dialog'
import { UserFormDialog } from './user-form-dialog'

const PAGE_SIZE = 25

const dateFormatter = new Intl.DateTimeFormat('es-CU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Havana',
})

function formatDate(value: string | null): string {
  return value ? dateFormatter.format(new Date(value)) : 'Nunca'
}

type StatusFilter = 'all' | 'active' | 'inactive'
type TypeFilter = 'all' | UserType
type Feedback = { variant: 'success' | 'destructive'; message: string }

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [tipo, setTipo] = useState<TypeFilter>('all')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined)
  const [resetUser, setResetUser] = useState<User | null>(null)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  const usersQuery = useQuery({
    queryKey: ['users', { page, search, status, tipo }],
    queryFn: () =>
      listUsers({
        page,
        search,
        isActive: status === 'all' ? undefined : status === 'active',
        tipo: tipo === 'all' ? undefined : tipo,
      }),
    placeholderData: keepPreviousData,
  })

  const toggleMutation = useMutation({
    mutationFn: (target: User) => updateUser(target.id, { is_active: !target.is_active }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      setFeedback({
        variant: 'success',
        message: updated.is_active ? 'Usuario activado.' : 'Usuario desactivado.',
      })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message:
          error instanceof ApiError ? error.message : 'No se pudo actualizar el usuario.',
      })
    },
  })

  const totalPages = Math.max(1, Math.ceil((usersQuery.data?.count ?? 0) / PAGE_SIZE))
  const users = usersQuery.data?.results ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Administradores y clientes del panel.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingUser(undefined)
            setFormOpen(true)
          }}
        >
          <Plus aria-hidden="true" />
          Nuevo usuario
        </Button>
      </header>

      {feedback && (
        <Alert variant={feedback.variant}>
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>{feedback.message}</span>
            <button
              type="button"
              className="text-xs font-medium underline underline-offset-4"
              onClick={() => setFeedback(null)}
            >
              Cerrar
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Buscar usuarios"
            placeholder="Buscar por nombre o correo…"
            className="pl-8"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>

        <select
          aria-label="Filtrar por tipo"
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          value={tipo}
          onChange={(event) => {
            setTipo(event.target.value as TypeFilter)
            setPage(1)
          }}
        >
          <option value="all">Todos los tipos</option>
          <option value="admin">Administradores</option>
          <option value="cliente">Clientes</option>
        </select>

        <select
          aria-label="Filtrar por estado"
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as StatusFilter)
            setPage(1)
          }}
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>

        {usersQuery.isFetching && !usersQuery.isPending && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
            Actualizando…
          </span>
        )}
      </div>

      {usersQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {usersQuery.error instanceof ApiError
              ? usersQuery.error.message
              : 'No se pudo cargar la lista de usuarios.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Último acceso</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isPending && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  Cargando usuarios…
                </TableCell>
              </TableRow>
            )}

            {!usersQuery.isPending && users.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No hay usuarios que coincidan con el filtro.
                </TableCell>
              </TableRow>
            )}

            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="font-medium">{user.nombre || 'Sin nombre'}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </TableCell>
                <TableCell>
                  <Badge variant={user.tipo === 'admin' ? 'default' : 'outline'}>
                    {user.tipo === 'admin' ? 'Administrador' : 'Cliente'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={user.is_active ? 'success' : 'secondary'}>
                    {user.is_active ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(user.last_login)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingUser(user)
                        setFormOpen(true)
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleMutation.isPending || user.id === currentUser?.id}
                      title={
                        user.id === currentUser?.id
                          ? 'No puedes desactivar tu propia cuenta.'
                          : undefined
                      }
                      onClick={() => toggleMutation.mutate(user)}
                    >
                      {user.is_active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!user.is_active || user.tipo !== 'admin'}
                      title={
                        user.tipo !== 'admin'
                          ? 'Los clientes no inician sesión; no tienen contraseña que restablecer.'
                          : user.is_active
                            ? undefined
                            : 'Activa el usuario antes de restablecer su contraseña.'
                      }
                      onClick={() => setResetUser(user)}
                    >
                      Restablecer
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {usersQuery.data?.count ?? 0} usuario(s) · página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || usersQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || usersQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>

      {formOpen && (
        <UserFormDialog
          key={editingUser?.id ?? 'new'}
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false)
          }}
          user={editingUser}
          onSaved={(message) => setFeedback({ variant: 'success', message })}
        />
      )}

      {resetUser && (
        <ResetPasswordDialog
          open
          onOpenChange={(open) => {
            if (!open) setResetUser(null)
          }}
          user={resetUser}
          onSent={(message) => {
            setResetUser(null)
            setFeedback({ variant: 'success', message })
          }}
        />
      )}
    </div>
  )
}
