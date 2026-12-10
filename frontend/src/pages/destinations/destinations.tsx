import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPin, Plus, RefreshCw, Search } from 'lucide-react'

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
import {
  ApiError,
  deleteDestination,
  listDestinations,
  updateDestination,
  type Destination,
} from '@/lib/api'

import { DeleteDestinationDialog } from './delete-destination-dialog'
import { DestinationFormDialog } from './destination-form-dialog'

const PAGE_SIZE = 25

const dateFormatter = new Intl.DateTimeFormat('es-CU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Havana',
})

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value))
}

type StatusFilter = 'all' | 'active' | 'inactive'
type Feedback = { variant: 'success' | 'destructive'; message: string }

export function DestinationsPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingDestination, setEditingDestination] = useState<Destination | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  const destinationsQuery = useQuery({
    queryKey: ['destinations', { page, search, status }],
    queryFn: () =>
      listDestinations({
        page,
        search,
        isActive: status === 'all' ? undefined : status === 'active',
      }),
    placeholderData: keepPreviousData,
  })

  const toggleMutation = useMutation({
    mutationFn: (target: Destination) =>
      updateDestination(target.id, { is_active: !target.is_active }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['destinations'] })
      setFeedback({
        variant: 'success',
        message: updated.is_active ? 'Destino activado.' : 'Destino desactivado.',
      })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message:
          error instanceof ApiError ? error.message : 'No se pudo actualizar el destino.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (target: Destination) => deleteDestination(target.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['destinations'] })
      setDeleteTarget(null)
      setFeedback({ variant: 'success', message: 'Destino eliminado.' })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message:
          error instanceof ApiError ? error.message : 'No se pudo eliminar el destino.',
      })
    },
  })

  const totalPages = Math.max(1, Math.ceil((destinationsQuery.data?.count ?? 0) / PAGE_SIZE))
  const destinations = destinationsQuery.data?.results ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Destinos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ciudades y lugares que ofrece la agencia.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingDestination(undefined)
            setFormOpen(true)
          }}
        >
          <Plus aria-hidden="true" />
          Nuevo destino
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
            aria-label="Buscar destinos"
            placeholder="Buscar por nombre o provincia…"
            className="pl-8"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>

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

        {destinationsQuery.isFetching && !destinationsQuery.isPending && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
            Actualizando…
          </span>
        )}
      </div>

      {destinationsQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {destinationsQuery.error instanceof ApiError
              ? destinationsQuery.error.message
              : 'No se pudo cargar la lista de destinos.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Destino</TableHead>
              <TableHead>País</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Actualizado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {destinationsQuery.isPending && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  Cargando destinos…
                </TableCell>
              </TableRow>
            )}

            {!destinationsQuery.isPending && destinations.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No hay destinos que coincidan con el filtro.
                </TableCell>
              </TableRow>
            )}

            {destinations.map((destination) => (
              <TableRow key={destination.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {destination.imagen ? (
                      <img
                        src={destination.imagen}
                        alt=""
                        className="size-10 rounded-md border object-cover"
                      />
                    ) : (
                      <span className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                        <MapPin className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <div>
                      <div className="font-medium">{destination.nombre}</div>
                      <div className="text-xs text-muted-foreground">
                        {destination.provincia}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{destination.pais}</TableCell>
                <TableCell>
                  <Badge variant={destination.is_active ? 'success' : 'secondary'}>
                    {destination.is_active ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(destination.updated_at)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingDestination(destination)
                        setFormOpen(true)
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(destination)}
                    >
                      {destination.is_active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => setDeleteTarget(destination)}
                    >
                      Eliminar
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
          {destinationsQuery.data?.count ?? 0} destino(s) · página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || destinationsQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || destinationsQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>

      {formOpen && (
        <DestinationFormDialog
          key={editingDestination?.id ?? 'new'}
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false)
          }}
          destination={editingDestination}
          onSaved={(message) => setFeedback({ variant: 'success', message })}
        />
      )}

      {deleteTarget && (
        <DeleteDestinationDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          destination={deleteTarget}
          isPending={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget)}
        />
      )}
    </div>
  )
}
