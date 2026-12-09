import { Bus, RefreshCw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { getHealth } from '@/lib/api'

const dateFormatter = new Intl.DateTimeFormat('es-CU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Havana',
})

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: 1,
  })

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4">
          <Bus className="size-6 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">Pedrocarr</p>
            <p className="text-xs text-muted-foreground">Panel de administración</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Panel listo para empezar</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Scaffold de M0 con React, Vite, Tailwind y shadcn/ui. La autenticación y los
          módulos del catálogo llegan en los próximos hitos.
        </p>

        <Card className="mt-8 max-w-xl">
          <CardHeader>
            <CardTitle>Estado de la API</CardTitle>
            <CardDescription>Consulta al endpoint público /api/v1/health/.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {health.isPending && <p className="text-muted-foreground">Consultando…</p>}

            {health.isError && (
              <p className="text-destructive">
                No se pudo contactar con la API. ¿Está corriendo el backend en el puerto
                8000?
              </p>
            )}

            {health.data && (
              <div className="space-y-1">
                <p className="flex items-center gap-2 font-medium">
                  <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  Conectada
                </p>
                <p className="text-muted-foreground">
                  Última respuesta: {dateFormatter.format(new Date(health.data.time))}
                </p>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => void health.refetch()}
              disabled={health.isFetching}
            >
              <RefreshCw
                className={health.isFetching ? 'animate-spin' : undefined}
                aria-hidden="true"
              />
              Reintentar
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
