import { Bus, RefreshCw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Panel de administración</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Gestiona los usuarios y el catálogo de destinos, rutas, tarifas y tasas de cambio; en
          los próximos hitos se sumarán las reservas.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Usuarios</CardTitle>
            <CardDescription>Administradores y clientes del panel.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/usuarios">Gestionar usuarios</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Destinos</CardTitle>
            <CardDescription>Ciudades y lugares del catálogo.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/destinos">Gestionar destinos</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rutas</CardTitle>
            <CardDescription>Trayectos entre destinos y su transporte.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/rutas">Gestionar rutas</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tarifas</CardTitle>
            <CardDescription>Precios por ruta, pasajero y moneda.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/tarifas">Gestionar tarifas</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tasas de cambio</CardTitle>
            <CardDescription>Conversión configurable entre CUP, USD y EUR.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/tasas-de-cambio">Gestionar tasas</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado de la API</CardTitle>
            <CardDescription>Consulta al endpoint público /api/v1/health/.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {health.isPending && <p className="text-muted-foreground">Consultando…</p>}

            {health.isError && (
              <p className="text-destructive">
                No se pudo contactar con la API. ¿Está corriendo el backend en el puerto 8000?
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
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Bus className="size-4" aria-hidden="true" />
        Pedrocarr · Panel interno
      </p>
    </div>
  )
}
