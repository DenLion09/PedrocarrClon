import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Destination } from '@/lib/api'

interface DeleteDestinationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  destination: Destination
  isPending: boolean
  onConfirm: () => void
}

export function DeleteDestinationDialog({
  open,
  onOpenChange,
  destination,
  isPending,
  onConfirm,
}: DeleteDestinationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar destino</DialogTitle>
          <DialogDescription>
            ¿Seguro que quieres eliminar <strong>{destination.nombre}</strong>? Si tiene rutas o
            reservas asociadas, desactívalo en lugar de eliminarlo.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Eliminando…' : 'Eliminar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
