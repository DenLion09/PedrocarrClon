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
  createRoute,
  listAllDestinations,
  updateRoute,
  type Route,
  type RoutePayload,
  type TransportType,
} from '@/lib/api'

interface RouteFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  route?: Route
  onSaved: (message: string) => void
}

export function RouteFormDialog({ open, onOpenChange, route, onSaved }: RouteFormDialogProps) {
  const queryClient = useQueryClient()
  const isEditing = route !== undefined

  const destinationsQuery = useQuery({
    queryKey: ['all-destinations'],
    queryFn: listAllDestinations,
  })

  const [origen, setOrigen] = useState(route?.origen ?? 0)
  const [destino, setDestino] = useState(route?.destino ?? 0)
  const [tipoTransporte, setTipoTransporte] = useState<TransportType>(
    route?.tipo_transporte ?? 'omnibus',
  )
  const [duracionMin, setDuracionMin] = useState(String(route?.duracion_min ?? ''))
  const [distanciaKm, setDistanciaKm] = useState(route?.distancia_km ?? '')
  const [isActive, setIsActive] = useState(route?.is_active ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: RoutePayload) =>
      isEditing ? updateRoute(route.id, payload) : createRoute(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['routes'] })
      void queryClient.invalidateQueries({ queryKey: ['all-routes'] })
      onOpenChange(false)
      onSaved(isEditing ? 'Ruta actualizada.' : 'Ruta creada.')
    },
    onError: (err) => {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la ruta. Inténtalo de nuevo.',
      )
    },
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!origen || !destino) {
      setError('Selecciona el origen y el destino.')
      return
    }
    if (origen === destino) {
      setError('El origen y el destino deben ser distintos.')
      return
    }

    const duracion = Number(duracionMin)
    if (!Number.isInteger(duracion) || duracion <= 0) {
      setError('La duración debe ser un número entero de minutos mayor que cero.')
      return
    }

    const distancia = Number(distanciaKm)
    if (!Number.isFinite(distancia) || distancia <= 0) {
      setError('La distancia debe ser mayor que cero.')
      return
    }

    await mutation
      .mutateAsync({
        origen,
        destino,
        tipo_transporte: tipoTransporte,
        duracion_min: duracion,
        distancia_km: distancia.toFixed(1),
        is_active: isActive,
      })
      .catch(() => undefined)
  }

  const destinations = destinationsQuery.data ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar ruta' : 'Nueva ruta'}</DialogTitle>
          <DialogDescription>
            Define el trayecto entre dos destinos y sus datos operativos.
          </DialogDescription>
        </DialogHeader>

        <form id="route-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {destinationsQuery.isError && (
            <Alert variant="destructive">
              <AlertDescription>No se pudieron cargar los destinos.</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="route-origen">Origen</Label>
              <Select
                id="route-origen"
                required
                value={origen || ''}
                onChange={(event) => setOrigen(Number(event.target.value))}
              >
                <option value="">Selecciona un destino</option>
                {destinations.map((destination) => (
                  <option key={destination.id} value={destination.id}>
                    {destination.nombre} ({destination.provincia})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="route-destino">Destino</Label>
              <Select
                id="route-destino"
                required
                value={destino || ''}
                onChange={(event) => setDestino(Number(event.target.value))}
              >
                <option value="">Selecciona un destino</option>
                {destinations.map((destination) => (
                  <option key={destination.id} value={destination.id}>
                    {destination.nombre} ({destination.provincia})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="route-transporte">Tipo de transporte</Label>
            <Select
              id="route-transporte"
              value={tipoTransporte}
              onChange={(event) => setTipoTransporte(event.target.value as TransportType)}
            >
              <option value="omnibus">Ómnibus</option>
              <option value="minibus">Minibús</option>
              <option value="auto">Auto</option>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="route-duracion">Duración (min)</Label>
              <Input
                id="route-duracion"
                type="number"
                min={1}
                step={1}
                required
                value={duracionMin}
                onChange={(event) => setDuracionMin(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="route-distancia">Distancia (km)</Label>
              <Input
                id="route-distancia"
                type="number"
                min={0.1}
                step={0.1}
                required
                value={distanciaKm}
                onChange={(event) => setDistanciaKm(event.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="route-active"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <Label htmlFor="route-active">Ruta activa</Label>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="route-form"
            disabled={mutation.isPending || destinationsQuery.isPending}
          >
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
