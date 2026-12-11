import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Route } from '@/lib/api'

interface DeleteRouteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  route: Route
  isPending: boolean
  onConfirm: () => void
}

export function DeleteRouteDialog({
  open,
  onOpenChange,
  route,
  isPending,
  onConfirm,
}: DeleteRouteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar ruta</DialogTitle>
          <DialogDescription>
            ¿Seguro que quieres eliminar{' '}
            <strong>
              {route.origen_detalle.nombre} → {route.destino_detalle.nombre}
            </strong>
            ? Si tiene tarifas o reservas asociadas, desactívala en lugar de eliminarla.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending ? 'Eliminando…' : 'Eliminar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
