import { useMutation } from '@tanstack/react-query'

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
import { ApiError, requestUserPasswordReset, type User } from '@/lib/api'

interface ResetPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
  onSent: (message: string) => void
}

export function ResetPasswordDialog({
  open,
  onOpenChange,
  user,
  onSent,
}: ResetPasswordDialogProps) {
  const mutation = useMutation({
    mutationFn: () => requestUserPasswordReset(user.id),
    onSuccess: () => {
      onOpenChange(false)
      onSent(`Se envió un correo con instrucciones a ${user.email}.`)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restablecer contraseña</DialogTitle>
          <DialogDescription>
            Se enviará un enlace de restablecimiento a <strong>{user.email}</strong>. El enlace
            caduca en una hora.
          </DialogDescription>
        </DialogHeader>

        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo enviar el correo. Inténtalo de nuevo.'}
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Enviando…' : 'Enviar correo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
