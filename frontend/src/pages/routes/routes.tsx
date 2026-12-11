import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw, Route as RouteIcon, Search } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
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
  deleteRoute,
  listRoutes,
  updateRoute,
  type Route,
  type TransportType,
} from '@/lib/api'

import { DeleteRouteDialog } from './delete-route-dialog'
import { RouteFormDialog } from './route-form-dialog'

const PAGE_SIZE = 25

type StatusFilter = 'all' | 'active' | 'inactive'
type TransportFilter = 'all' | TransportType
type Feedback = { variant: 'success' | 'destructive'; message: string }

export function RoutesPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [transport, setTransport] = useState<TransportFilter>('all')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingRoute, setEditingRoute] = useState<Route | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<Route | null>(null)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  const routesQuery = useQuery({
    queryKey: ['routes', { page, search, status, transport }],
    queryFn: () =>
      listRoutes({
        page,
        search,
        isActive: status === 'all' ? undefined : status === 'active',
        tipoTransporte: transport === 'all' ? undefined : transport,
      }),
    placeholderData: keepPreviousData,
  })

  function refreshRoutes() {
    void queryClient.invalidateQueries({ queryKey: ['routes'] })
    void queryClient.invalidateQueries({ queryKey: ['all-routes'] })
  }

  const toggleMutation = useMutation({
    mutationFn: (target: Route) => updateRoute(target.id, { is_active: !target.is_active }),
    onSuccess: (updated) => {
      refreshRoutes()
      setFeedback({
        variant: 'success',
        message: updated.is_active ? 'Ruta activada.' : 'Ruta desactivada.',
      })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message: error instanceof ApiError ? error.message : 'No se pudo actualizar la ruta.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (target: Route) => deleteRoute(target.id),
    onSuccess: () => {
      refreshRoutes()
      setDeleteTarget(null)
      setFeedback({ variant: 'success', message: 'Ruta eliminada.' })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message: error instanceof ApiError ? error.message : 'No se pudo eliminar la ruta.',
      })
    },
  })

  const totalPages = Math.max(1, Math.ceil((routesQuery.data?.count ?? 0) / PAGE_SIZE))
  const routes = routesQuery.data?.results ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rutas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Trayectos entre destinos con su transporte, duración y distancia.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingRoute(undefined)
            setFormOpen(true)
          }}
        >
          <Plus aria-hidden="true" />
          Nueva ruta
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
            aria-label="Buscar rutas"
            placeholder="Buscar por origen o destino…"
            className="pl-8"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>

        <Select
          aria-label="Filtrar por estado"
          className="w-auto"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as StatusFilter)
            setPage(1)
          }}
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activas</option>
          <option value="inactive">Inactivas</option>
        </Select>

        <Select
          aria-label="Filtrar por transporte"
          className="w-auto"
          value={transport}
          onChange={(event) => {
            setTransport(event.target.value as TransportFilter)
            setPage(1)
          }}
        >
          <option value="all">Todos los transportes</option>
          <option value="omnibus">Ómnibus</option>
          <option value="minibus">Minibús</option>
          <option value="auto">Auto</option>
        </Select>

        {routesQuery.isFetching && !routesQuery.isPending && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
            Actualizando…
          </span>
        )}
      </div>

      {routesQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {routesQuery.error instanceof ApiError
              ? routesQuery.error.message
              : 'No se pudo cargar la lista de rutas.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ruta</TableHead>
              <TableHead>Transporte</TableHead>
              <TableHead>Duración</TableHead>
              <TableHead>Distancia</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {routesQuery.isPending && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  Cargando rutas…
                </TableCell>
              </TableRow>
            )}

            {!routesQuery.isPending && routes.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No hay rutas que coincidan con el filtro.
                </TableCell>
              </TableRow>
            )}

            {routes.map((route) => (
              <TableRow key={route.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                      <RouteIcon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="font-medium">
                        {route.origen_detalle.nombre} → {route.destino_detalle.nombre}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {route.origen_detalle.provincia} → {route.destino_detalle.provincia}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{route.tipo_transporte_display}</TableCell>
                <TableCell className="text-muted-foreground">{route.duracion_min} min</TableCell>
                <TableCell className="text-muted-foreground">{route.distancia_km} km</TableCell>
                <TableCell>
                  <Badge variant={route.is_active ? 'success' : 'secondary'}>
                    {route.is_active ? 'Activa' : 'Inactiva'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingRoute(route)
                        setFormOpen(true)
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(route)}
                    >
                      {route.is_active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => setDeleteTarget(route)}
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
          {routesQuery.data?.count ?? 0} ruta(s) · página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || routesQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || routesQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>

      {formOpen && (
        <RouteFormDialog
          key={editingRoute?.id ?? 'new'}
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false)
          }}
          route={editingRoute}
          onSaved={(message) => {
            refreshRoutes()
            setFeedback({ variant: 'success', message })
          }}
        />
      )}

      {deleteTarget && (
        <DeleteRouteDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          route={deleteTarget}
          isPending={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget)}
        />
      )}
    </div>
  )
}
