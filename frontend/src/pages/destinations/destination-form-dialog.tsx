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
  createDestination,
  updateDestination,
  type Destination,
  type DestinationPayload,
} from '@/lib/api'

interface DestinationFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  destination?: Destination
  onSaved: (message: string) => void
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024

export function DestinationFormDialog({
  open,
  onOpenChange,
  destination,
  onSaved,
}: DestinationFormDialogProps) {
  const queryClient = useQueryClient()
  const isEditing = destination !== undefined

  const [nombre, setNombre] = useState(destination?.nombre ?? '')
  const [provincia, setProvincia] = useState(destination?.provincia ?? '')
  const [pais, setPais] = useState(destination?.pais ?? 'Cuba')
  const [descripcion, setDescripcion] = useState(destination?.descripcion ?? '')
  const [isActive, setIsActive] = useState(destination?.is_active ?? true)
  const [imagen, setImagen] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: DestinationPayload) =>
      isEditing ? updateDestination(destination.id, payload) : createDestination(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['destinations'] })
      onOpenChange(false)
      onSaved(isEditing ? 'Destino actualizado.' : 'Destino creado.')
    },
    onError: (err) => {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar el destino. Inténtalo de nuevo.',
      )
    },
  })

  function handleImageChange(file: File | null) {
    setError(null)
    if (file && file.size > MAX_IMAGE_BYTES) {
      setImagen(null)
      setError('La imagen no puede superar los 2 MB.')
      return
    }
    setImagen(file)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const payload: DestinationPayload = {
      nombre: nombre.trim(),
      provincia: provincia.trim(),
      pais: pais.trim() || 'Cuba',
      descripcion,
      is_active: isActive,
    }
    if (imagen) payload.imagen = imagen

    await mutation.mutateAsync(payload).catch(() => undefined)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar destino' : 'Nuevo destino'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Actualiza los datos del destino. Solo se permite un nombre por destino.'
              : 'Registra una ciudad o lugar que ofrecerá la agencia.'}
          </DialogDescription>
        </DialogHeader>

        <form id="destination-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="destination-nombre">Nombre</Label>
            <Input
              id="destination-nombre"
              required
              maxLength={120}
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="destination-provincia">Provincia</Label>
              <Input
                id="destination-provincia"
                required
                maxLength={100}
                value={provincia}
                onChange={(event) => setProvincia(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination-pais">País</Label>
              <Input
                id="destination-pais"
                maxLength={100}
                value={pais}
                onChange={(event) => setPais(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="destination-descripcion">Descripción</Label>
            <textarea
              id="destination-descripcion"
              rows={3}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
              value={descripcion}
              onChange={(event) => setDescripcion(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="destination-imagen">Imagen</Label>
            {destination?.imagen && !imagen && (
              <img
                src={destination.imagen}
                alt={`Imagen actual de ${destination.nombre}`}
                className="h-24 w-full rounded-md border object-cover"
              />
            )}
            <Input
              id="destination-imagen"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => handleImageChange(event.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              JPG, PNG o WebP de hasta 2 MB. {imagen ? `Seleccionado: ${imagen.name}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="destination-active"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <Label htmlFor="destination-active">Destino activo</Label>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="destination-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
