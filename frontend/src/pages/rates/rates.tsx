import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calculator, Plus, ReceiptText, RefreshCw, Search } from 'lucide-react'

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
  deleteRate,
  listAllRoutes,
  listRates,
  updateRate,
  type Currency,
  type PassengerType,
  type Rate,
} from '@/lib/api'
import { formatDateOnly, formatMoney } from '@/lib/format'

import { DeleteRateDialog } from './delete-rate-dialog'
import { QuoteDialog } from './quote-dialog'
import { RateFormDialog } from './rate-form-dialog'

const PAGE_SIZE = 25

type StatusFilter = 'all' | 'active' | 'inactive'
type CurrencyFilter = 'all' | Currency
type PassengerFilter = 'all' | PassengerType
type Feedback = { variant: 'success' | 'destructive'; message: string }

export function RatesPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [ruta, setRuta] = useState('all')
  const [moneda, setMoneda] = useState<CurrencyFilter>('all')
  const [tipoPasajero, setTipoPasajero] = useState<PassengerFilter>('all')
  const [vigente, setVigente] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<Rate | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<Rate | null>(null)
  const [quoteOpen, setQuoteOpen] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  const routesQuery = useQuery({ queryKey: ['all-routes'], queryFn: listAllRoutes })

  const ratesQuery = useQuery({
    queryKey: ['rates', { page, search, status, ruta, moneda, tipoPasajero, vigente }],
    queryFn: () =>
      listRates({
        page,
        search,
        isActive: status === 'all' ? undefined : status === 'active',
        ruta: ruta === 'all' ? undefined : Number(ruta),
        moneda: moneda === 'all' ? undefined : moneda,
        tipoPasajero: tipoPasajero === 'all' ? undefined : tipoPasajero,
        vigente: vigente || undefined,
      }),
    placeholderData: keepPreviousData,
  })

  const toggleMutation = useMutation({
    mutationFn: (target: Rate) => updateRate(target.id, { is_active: !target.is_active }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['rates'] })
      setFeedback({
        variant: 'success',
        message: updated.is_active ? 'Tarifa activada.' : 'Tarifa desactivada.',
      })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message: error instanceof ApiError ? error.message : 'No se pudo actualizar la tarifa.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (target: Rate) => deleteRate(target.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rates'] })
      setDeleteTarget(null)
      setFeedback({ variant: 'success', message: 'Tarifa eliminada.' })
    },
    onError: (error) => {
      setFeedback({
        variant: 'destructive',
        message: error instanceof ApiError ? error.message : 'No se pudo eliminar la tarifa.',
      })
    },
  })

  const totalPages = Math.max(1, Math.ceil((ratesQuery.data?.count ?? 0) / PAGE_SIZE))
  const rates = ratesQuery.data?.results ?? []
  const routes = routesQuery.data ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tarifas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Precios por ruta, tipo de pasajero y moneda, con su vigencia.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setQuoteOpen(true)}>
            <Calculator aria-hidden="true" />
            Calcular total
          </Button>
          <Button
            onClick={() => {
              setEditingRate(undefined)
              setFormOpen(true)
            }}
          >
            <Plus aria-hidden="true" />
            Nueva tarifa
          </Button>
        </div>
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
            aria-label="Buscar tarifas"
            placeholder="Buscar por origen o destino…"
            className="pl-8"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>

        <Select
          aria-label="Filtrar por ruta"
          className="w-auto max-w-64"
          value={ruta}
          onChange={(event) => {
            setRuta(event.target.value)
            setPage(1)
          }}
        >
          <option value="all">Todas las rutas</option>
          {routes.map((route) => (
            <option key={route.id} value={route.id}>
              {route.origen_detalle.nombre} → {route.destino_detalle.nombre}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filtrar por moneda"
          className="w-auto"
          value={moneda}
          onChange={(event) => {
            setMoneda(event.target.value as CurrencyFilter)
            setPage(1)
          }}
        >
          <option value="all">Todas las monedas</option>
          <option value="CUP">CUP</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </Select>

        <Select
          aria-label="Filtrar por tipo de tarifa"
          className="w-auto"
          value={tipoPasajero}
          onChange={(event) => {
            setTipoPasajero(event.target.value as PassengerFilter)
            setPage(1)
          }}
        >
          <option value="all">Todos los tipos</option>
          <option value="adulto">Adultos</option>
          <option value="nino">Niños</option>
          <option value="carga_sin_acompanante">Carga sin acompañante</option>
        </Select>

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

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Vigente el
          <Input
            type="date"
            aria-label="Filtrar por fecha de vigencia"
            className="w-auto"
            value={vigente}
            onChange={(event) => {
              setVigente(event.target.value)
              setPage(1)
            }}
          />
        </label>

        {ratesQuery.isFetching && !ratesQuery.isPending && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
            Actualizando…
          </span>
        )}
      </div>

      {ratesQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {ratesQuery.error instanceof ApiError
              ? ratesQuery.error.message
              : 'No se pudo cargar la lista de tarifas.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ruta</TableHead>
              <TableHead>Pasajero</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead>Vigencia</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ratesQuery.isPending && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  Cargando tarifas…
                </TableCell>
              </TableRow>
            )}

            {!ratesQuery.isPending && rates.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No hay tarifas que coincidan con el filtro.
                </TableCell>
              </TableRow>
            )}

            {rates.map((rate) => (
              <TableRow key={rate.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                      <ReceiptText className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="font-medium">
                        {rate.ruta_detalle.origen.nombre} → {rate.ruta_detalle.destino.nombre}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {rate.ruta_detalle.tipo_transporte_display}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{rate.tipo_pasajero_display}</TableCell>
                <TableCell className="font-medium">
                  {formatMoney(rate.precio, rate.moneda)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDateOnly(rate.vigente_desde)} —{' '}
                  {rate.vigente_hasta ? formatDateOnly(rate.vigente_hasta) : 'sin fin'}
                </TableCell>
                <TableCell>
                  <Badge variant={rate.is_active ? 'success' : 'secondary'}>
                    {rate.is_active ? 'Activa' : 'Inactiva'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingRate(rate)
                        setFormOpen(true)
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(rate)}
                    >
                      {rate.is_active ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => setDeleteTarget(rate)}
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
          {ratesQuery.data?.count ?? 0} tarifa(s) · página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || ratesQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || ratesQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>

      {formOpen && (
        <RateFormDialog
          key={editingRate?.id ?? 'new'}
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false)
          }}
          rate={editingRate}
          onSaved={(message) => setFeedback({ variant: 'success', message })}
        />
      )}

      {deleteTarget && (
        <DeleteRateDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          rate={deleteTarget}
          isPending={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget)}
        />
      )}

      {quoteOpen && <QuoteDialog open onOpenChange={(open) => setQuoteOpen(open)} />}
    </div>
  )
}
