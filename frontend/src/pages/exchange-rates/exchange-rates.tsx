import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft, Plus, RefreshCw } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { ApiError, listExchangeRates, type Currency } from '@/lib/api'
import { formatDateOnly } from '@/lib/format'

import { ExchangeRateFormDialog } from './exchange-rate-form-dialog'

const PAGE_SIZE = 25

type CurrencyFilter = 'all' | Currency
type Feedback = { variant: 'success' | 'destructive'; message: string }

export function ExchangeRatesPage() {
  const [page, setPage] = useState(1)
  const [monedaOrigen, setMonedaOrigen] = useState<CurrencyFilter>('all')
  const [monedaDestino, setMonedaDestino] = useState<CurrencyFilter>('all')
  const [fecha, setFecha] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const exchangeRatesQuery = useQuery({
    queryKey: ['exchange-rates', { page, monedaOrigen, monedaDestino, fecha }],
    queryFn: () =>
      listExchangeRates({
        page,
        monedaOrigen: monedaOrigen === 'all' ? undefined : monedaOrigen,
        monedaDestino: monedaDestino === 'all' ? undefined : monedaDestino,
        fecha: fecha || undefined,
      }),
    placeholderData: keepPreviousData,
  })

  const totalPages = Math.max(1, Math.ceil((exchangeRatesQuery.data?.count ?? 0) / PAGE_SIZE))
  const exchangeRates = exchangeRatesQuery.data?.results ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasas de cambio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Histórico configurable para convertir importes entre CUP, USD y EUR.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus aria-hidden="true" />
          Nueva tasa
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
        <Select
          aria-label="Filtrar por moneda origen"
          className="w-auto"
          value={monedaOrigen}
          onChange={(event) => {
            setMonedaOrigen(event.target.value as CurrencyFilter)
            setPage(1)
          }}
        >
          <option value="all">Origen: todas</option>
          <option value="CUP">CUP</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </Select>

        <Select
          aria-label="Filtrar por moneda destino"
          className="w-auto"
          value={monedaDestino}
          onChange={(event) => {
            setMonedaDestino(event.target.value as CurrencyFilter)
            setPage(1)
          }}
        >
          <option value="all">Destino: todas</option>
          <option value="CUP">CUP</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </Select>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Fecha
          <Input
            type="date"
            aria-label="Filtrar por fecha"
            className="w-auto"
            value={fecha}
            onChange={(event) => {
              setFecha(event.target.value)
              setPage(1)
            }}
          />
        </label>

        {exchangeRatesQuery.isFetching && !exchangeRatesQuery.isPending && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
            Actualizando…
          </span>
        )}
      </div>

      {exchangeRatesQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {exchangeRatesQuery.error instanceof ApiError
              ? exchangeRatesQuery.error.message
              : 'No se pudo cargar el histórico de tasas.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Par de monedas</TableHead>
              <TableHead>Tasa</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exchangeRatesQuery.isPending && (
              <TableRow>
                <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                  Cargando tasas…
                </TableCell>
              </TableRow>
            )}

            {!exchangeRatesQuery.isPending && exchangeRates.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                  No hay tasas que coincidan con el filtro.
                </TableCell>
              </TableRow>
            )}

            {exchangeRates.map((rate) => (
              <TableRow key={rate.id}>
                <TableCell>{formatDateOnly(rate.fecha)}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-2 font-medium">
                    {rate.moneda_origen}
                    <ArrowRightLeft className="size-3 text-muted-foreground" aria-hidden="true" />
                    {rate.moneda_destino}
                  </span>
                </TableCell>
                <TableCell className="font-medium">{rate.tasa}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {exchangeRatesQuery.data?.count ?? 0} tasa(s) · página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || exchangeRatesQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || exchangeRatesQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>

      {formOpen && (
        <ExchangeRateFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false)
          }}
          onSaved={(message) => setFeedback({ variant: 'success', message })}
        />
      )}
    </div>
  )
}
