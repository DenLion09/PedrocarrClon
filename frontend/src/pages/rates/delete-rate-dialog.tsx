import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatMoney } from '@/lib/format'
import type { Rate } from '@/lib/api'

interface DeleteRateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rate: Rate
  isPending: boolean
  onConfirm: () => void
}

export function DeleteRateDialog({
  open,
  onOpenChange,
  rate,
  isPending,
  onConfirm,
}: DeleteRateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar tarifa</DialogTitle>
          <DialogDescription>
            ¿Seguro que quieres eliminar la tarifa de{' '}
            <strong>
              {rate.ruta_detalle.origen.nombre} → {rate.ruta_detalle.destino.nombre}
            </strong>{' '}
            ({rate.tipo_pasajero_display}, {formatMoney(rate.precio, rate.moneda)})? Si ya se usó
            en reservas, desactívala en lugar de eliminarla.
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
