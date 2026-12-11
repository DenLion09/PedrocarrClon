import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
import {
  ApiError,
  createRate,
  listAllRoutes,
  updateRate,
  type Currency,
  type PassengerType,
  type Rate,
  type RatePayload,
} from '@/lib/api'

interface RateFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rate?: Rate
  onSaved: (message: string) => void
}

function todayInHavana(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Havana' })
}

export function RateFormDialog({ open, onOpenChange, rate, onSaved }: RateFormDialogProps) {
  const queryClient = useQueryClient()
  const isEditing = rate !== undefined

  const routesQuery = useQuery({
    queryKey: ['all-routes'],
    queryFn: listAllRoutes,
  })

  const [ruta, setRuta] = useState(rate?.ruta ?? 0)
  const [moneda, setMoneda] = useState<Currency>(rate?.moneda ?? 'CUP')
  const [tipoPasajero, setTipoPasajero] = useState<PassengerType>(
    rate?.tipo_pasajero ?? 'adulto',
  )
  const [precio, setPrecio] = useState(rate?.precio ?? '')
  const [vigenteDesde, setVigenteDesde] = useState(rate?.vigente_desde ?? todayInHavana())
  const [vigenteHasta, setVigenteHasta] = useState(rate?.vigente_hasta ?? '')
  const [isActive, setIsActive] = useState(rate?.is_active ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: RatePayload) =>
      isEditing ? updateRate(rate.id, payload) : createRate(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rates'] })
      onOpenChange(false)
      onSaved(isEditing ? 'Tarifa actualizada.' : 'Tarifa creada.')
    },
    onError: (err) => {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la tarifa. Inténtalo de nuevo.',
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
    const monto = Number(precio)
    if (!Number.isFinite(monto) || monto <= 0) {
      setError('El precio debe ser mayor que cero.')
      return
    }
    if (!vigenteDesde) {
      setError('Indica la fecha de inicio de vigencia.')
      return
    }
    if (vigenteHasta && vigenteHasta < vigenteDesde) {
      setError('La fecha de fin no puede ser anterior a la de inicio.')
      return
    }

    await mutation
      .mutateAsync({
        ruta,
        moneda,
        tipo_pasajero: tipoPasajero,
        precio: monto.toFixed(2),
        vigente_desde: vigenteDesde,
        vigente_hasta: vigenteHasta || null,
        is_active: isActive,
      })
      .catch(() => undefined)
  }

  const routes = routesQuery.data ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar tarifa' : 'Nueva tarifa'}</DialogTitle>
          <DialogDescription>
            El precio se aplica por pasajero según la ruta, el tipo y la moneda. No pueden
            solaparse vigencias para la misma combinación.
          </DialogDescription>
        </DialogHeader>

        <form id="rate-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {routesQuery.isError && (
            <Alert variant="destructive">
              <AlertDescription>No se pudieron cargar las rutas.</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="rate-ruta">Ruta</Label>
            <Select
              id="rate-ruta"
              required
              value={ruta || ''}
              onChange={(event) => setRuta(Number(event.target.value))}
            >
              <option value="">Selecciona una ruta</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.origen_detalle.nombre} → {route.destino_detalle.nombre} (
                  {route.tipo_transporte_display}){route.is_active ? '' : ' · inactiva'}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rate-moneda">Moneda</Label>
              <Select
                id="rate-moneda"
                value={moneda}
                onChange={(event) => setMoneda(event.target.value as Currency)}
              >
                <option value="CUP">CUP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rate-tipo">Tipo de tarifa</Label>
              <Select
                id="rate-tipo"
                value={tipoPasajero}
                onChange={(event) => setTipoPasajero(event.target.value as PassengerType)}
              >
                <option value="adulto">Adulto</option>
                <option value="nino">Niño</option>
                <option value="carga_sin_acompanante">Carga sin acompañante</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rate-precio">Precio unitario</Label>
            <Input
              id="rate-precio"
              type="number"
              min={0.01}
              step={0.01}
              required
              value={precio}
              onChange={(event) => setPrecio(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rate-desde">Vigente desde</Label>
              <Input
                id="rate-desde"
                type="date"
                required
                value={vigenteDesde}
                onChange={(event) => setVigenteDesde(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rate-hasta">Vigente hasta</Label>
              <Input
                id="rate-hasta"
                type="date"
                value={vigenteHasta}
                onChange={(event) => setVigenteHasta(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Vacío = sin fecha de fin.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="rate-active"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <Label htmlFor="rate-active">Tarifa activa</Label>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="rate-form"
            disabled={mutation.isPending || routesQuery.isPending}
          >
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
