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
import { Select } from '@/components/ui/select'
import { ApiError, createExchangeRate, type Currency, type ExchangeRatePayload } from '@/lib/api'

interface ExchangeRateFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: (message: string) => void
}

function todayInHavana(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Havana' })
}

export function ExchangeRateFormDialog({
  open,
  onOpenChange,
  onSaved,
}: ExchangeRateFormDialogProps) {
  const queryClient = useQueryClient()

  const [monedaOrigen, setMonedaOrigen] = useState<Currency>('CUP')
  const [monedaDestino, setMonedaDestino] = useState<Currency>('USD')
  const [tasa, setTasa] = useState('')
  const [fecha, setFecha] = useState(todayInHavana())
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: ExchangeRatePayload) => createExchangeRate(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['exchange-rates'] })
      onOpenChange(false)
      onSaved('Tasa de cambio registrada.')
    },
    onError: (err) => {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la tasa de cambio. Inténtalo de nuevo.',
      )
    },
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (monedaOrigen === monedaDestino) {
      setError('Las monedas de origen y destino deben ser distintas.')
      return
    }
    const valor = Number(tasa)
    if (!Number.isFinite(valor) || valor <= 0) {
      setError('La tasa debe ser mayor que cero.')
      return
    }
    if (!fecha) {
      setError('Indica la fecha de la tasa.')
      return
    }

    await mutation
      .mutateAsync({
        moneda_origen: monedaOrigen,
        moneda_destino: monedaDestino,
        tasa: valor.toFixed(6),
        fecha,
      })
      .catch(() => undefined)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva tasa de cambio</DialogTitle>
          <DialogDescription>
            Indica cuántas unidades de la moneda destino equivalen a una de la moneda origen.
            Las tasas no se editan: se registra una nueva para otra fecha.
          </DialogDescription>
        </DialogHeader>

        <form id="exchange-rate-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="exchange-origen">Moneda origen</Label>
              <Select
                id="exchange-origen"
                value={monedaOrigen}
                onChange={(event) => setMonedaOrigen(event.target.value as Currency)}
              >
                <option value="CUP">CUP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="exchange-destino">Moneda destino</Label>
              <Select
                id="exchange-destino"
                value={monedaDestino}
                onChange={(event) => setMonedaDestino(event.target.value as Currency)}
              >
                <option value="CUP">CUP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="exchange-tasa">Tasa</Label>
              <Input
                id="exchange-tasa"
                type="number"
                min={0.000001}
                step={0.000001}
                required
                value={tasa}
                onChange={(event) => setTasa(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exchange-fecha">Fecha</Label>
              <Input
                id="exchange-fecha"
                type="date"
                required
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
              />
            </div>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="exchange-rate-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
