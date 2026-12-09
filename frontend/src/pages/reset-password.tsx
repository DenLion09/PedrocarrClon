import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, confirmPasswordReset } from '@/lib/api'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const uid = searchParams.get('uid')
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password !== confirmation) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setSubmitting(true)
    try {
      await confirmPasswordReset({ uid: uid ?? '', token: token ?? '', password })
      setDone(true)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo restablecer la contraseña. Inténtalo de nuevo.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const hasLink = Boolean(uid && token)

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/30 px-6 py-10">
      <div className="w-full max-w-sm space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Nueva contraseña</CardTitle>
            <CardDescription>
              {hasLink
                ? 'Define la contraseña que usarás para entrar al panel.'
                : 'Este enlace de restablecimiento no es válido.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {done && (
              <Alert variant="success">
                <AlertDescription>
                  Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión.
                </AlertDescription>
              </Alert>
            )}

            {!done && hasLink && (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña nueva</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmation">Repite la contraseña</Label>
                  <Input
                    id="confirmation"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Guardando…' : 'Guardar contraseña'}
                </Button>
              </form>
            )}

            <Button asChild variant="ghost" className="w-full">
              <Link to="/login">
                <ArrowLeft aria-hidden="true" />
                Volver al inicio de sesión
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
