import { useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'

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
import { ApiError, listAllRoutes, quoteRate, type Currency, type PassengerType, type Quote } from '@/lib/api'
import { formatDateOnly, formatMoney } from '@/lib/format'

const typeLabels: Record<PassengerType, string> = {
  adulto: 'Adultos',
  nino: 'Niños',
  carga_sin_acompanante: 'Carga sin acompañante',
}

interface QuoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function todayInHavana(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Havana' })
}

export function QuoteDialog({ open, onOpenChange }: QuoteDialogProps) {
  const routesQuery = useQuery({ queryKey: ['all-routes'], queryFn: listAllRoutes })

  const [ruta, setRuta] = useState(0)
  const [fechaViaje, setFechaViaje] = useState(todayInHavana())
  const [moneda, setMoneda] = useState<Currency>('CUP')
  const [monedaEquivalente, setMonedaEquivalente] = useState<'' | Currency>('')
  const [adultos, setAdultos] = useState('1')
  const [ninos, setNinos] = useState('0')
  const [bultos, setBultos] = useState('0')
  const [error, setError] = useState<string | null>(null)
  const [quote, setQuote] = useState<Quote | null>(null)

  const mutation = useMutation({
    mutationFn: quoteRate,
    onSuccess: (result) => {
      setQuote(result)
      setError(null)
    },
    onError: (err) => {
      setQuote(null)
      setError(
        err instanceof ApiError ? err.message : 'No se pudo calcular el total de la reserva.',
      )
    },
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!ruta) {
      setError('Selecciona una ruta.')
      return
    }
    const adultosNum = Number(adultos)
    const ninosNum = Number(ninos)
    const bultosNum = Number(bultos)
    if (adultosNum + ninosNum + bultosNum <= 0) {
      setError('Debe indicar al menos un pasajero o bulto de carga.')
      return
    }

    await mutation
      .mutateAsync({
        ruta,
        fecha_viaje: fechaViaje,
        moneda,
        adultos: adultosNum,
        ninos: ninosNum,
        bultos: bultosNum,
        moneda_equivalente: monedaEquivalente || null,
      })
      .catch(() => undefined)
  }

  const routes = (routesQuery.data ?? []).filter((route) => route.is_active)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Calcular total de reserva</DialogTitle>
          <DialogDescription>
            Usa la tarifa vigente para la fecha de viaje, incluida la carga sin acompañante
            (precio × bultos), y convierte el total a otra moneda si lo necesitas.
          </DialogDescription>
        </DialogHeader>

        <form id="quote-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="quote-ruta">Ruta</Label>
            <Select
              id="quote-ruta"
              required
              value={ruta || ''}
              onChange={(event) => setRuta(Number(event.target.value))}
            >
              <option value="">Selecciona una ruta</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.origen_detalle.nombre} → {route.destino_detalle.nombre} (
                  {route.tipo_transporte_display})
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quote-fecha">Fecha de viaje</Label>
              <Input
                id="quote-fecha"
                type="date"
                required
                value={fechaViaje}
                onChange={(event) => setFechaViaje(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-moneda">Moneda de la tarifa</Label>
              <Select
                id="quote-moneda"
                value={moneda}
                onChange={(event) => setMoneda(event.target.value as Currency)}
              >
                <option value="CUP">CUP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="quote-adultos">Adultos</Label>
              <Input
                id="quote-adultos"
                type="number"
                min={0}
                step={1}
                value={adultos}
                onChange={(event) => setAdultos(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-ninos">Niños</Label>
              <Input
                id="quote-ninos"
                type="number"
                min={0}
                step={1}
                value={ninos}
                onChange={(event) => setNinos(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-bultos">Bultos de carga</Label>
              <Input
                id="quote-bultos"
                type="number"
                min={0}
                step={1}
                value={bultos}
                onChange={(event) => setBultos(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote-equivalente">Mostrar equivalente en</Label>
            <Select
              id="quote-equivalente"
              value={monedaEquivalente}
              onChange={(event) => setMonedaEquivalente(event.target.value as '' | Currency)}
            >
              <option value="">Sin conversión</option>
              <option value="CUP">CUP</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </Select>
          </div>
        </form>

        {quote && (
          <div className="space-y-2 rounded-md border bg-muted/40 p-4 text-sm">
            <p className="font-medium">
              Total: {formatMoney(quote.total, quote.moneda)} ·{' '}
              {formatDateOnly(quote.fecha_viaje)}
            </p>
            <ul className="space-y-1 text-muted-foreground">
              {quote.lineas.map((line) => (
                <li key={line.tipo_pasajero}>
                  {typeLabels[line.tipo_pasajero]}: {line.cantidad} ×{' '}
                  {formatMoney(line.precio_unitario, quote.moneda)} ={' '}
                  {formatMoney(line.subtotal, quote.moneda)}
                </li>
              ))}
            </ul>
            {quote.equivalente && (
              <p className="text-muted-foreground">
                Equivalente: {formatMoney(quote.equivalente.total, quote.equivalente.moneda)} (tasa{' '}
                {quote.equivalente.tasa})
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button type="submit" form="quote-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Calculando…' : 'Calcular'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
