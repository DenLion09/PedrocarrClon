import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/utils'
import type { Destination, Paginated, Route } from '@/lib/api'

import { RoutesPage } from './routes'

const { listRoutesMock, listAllDestinationsMock, createRouteMock, updateRouteMock, deleteRouteMock } =
  vi.hoisted(() => ({
    listRoutesMock: vi.fn(),
    listAllDestinationsMock: vi.fn(),
    createRouteMock: vi.fn(),
    updateRouteMock: vi.fn(),
    deleteRouteMock: vi.fn(),
  }))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    listRoutes: listRoutesMock,
    listAllDestinations: listAllDestinationsMock,
    createRoute: createRouteMock,
    updateRoute: updateRouteMock,
    deleteRoute: deleteRouteMock,
  }
})

const habana: Destination = {
  id: 1,
  nombre: 'La Habana',
  provincia: 'La Habana',
  descripcion: '',
  imagen: null,
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const varadero: Destination = {
  ...habana,
  id: 2,
  nombre: 'Varadero',
  provincia: 'Matanzas',
}

function buildRoute(overrides: Partial<Route> = {}): Route {
  return {
    id: 1,
    origen: 1,
    destino: 2,
    origen_detalle: { id: 1, nombre: 'La Habana', provincia: 'La Habana' },
    destino_detalle: { id: 2, nombre: 'Varadero', provincia: 'Matanzas' },
    tipo_transporte: 'omnibus',
    tipo_transporte_display: 'Ómnibus',
    duracion_min: 120,
    distancia_km: '140.0',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function buildPage(results: Route[]): Paginated<Route> {
  return { count: results.length, next: null, previous: null, results }
}

describe('RoutesPage', () => {
  beforeEach(() => {
    listRoutesMock.mockReset()
    listAllDestinationsMock.mockReset()
    createRouteMock.mockReset()
    updateRouteMock.mockReset()
    deleteRouteMock.mockReset()

    listAllDestinationsMock.mockResolvedValue([habana, varadero])
  })

  it('lista las rutas con transporte y estado', async () => {
    listRoutesMock.mockResolvedValue(
      buildPage([
        buildRoute(),
        buildRoute({ id: 2, tipo_transporte: 'minibus', tipo_transporte_display: 'Minibús' }),
      ]),
    )

    renderWithProviders(<RoutesPage />)

    expect((await screen.findAllByText('La Habana → Varadero')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ómnibus').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Minibús').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Activa')).toHaveLength(2)
  })

  it('crea una ruta desde el diálogo', async () => {
    listRoutesMock.mockResolvedValue(buildPage([]))
    createRouteMock.mockResolvedValue(buildRoute())

    const user = userEvent.setup()
    renderWithProviders(<RoutesPage />)

    await screen.findByText('No hay rutas que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nueva ruta' }))

    await user.selectOptions(screen.getByLabelText('Origen'), '1')
    await user.selectOptions(screen.getByLabelText('Destino'), '2')
    await user.type(screen.getByLabelText('Duración (min)'), '120')
    await user.type(screen.getByLabelText('Distancia (km)'), '140')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createRouteMock).toHaveBeenCalledWith({
        origen: 1,
        destino: 2,
        tipo_transporte: 'omnibus',
        duracion_min: 120,
        distancia_km: '140.0',
        is_active: true,
      })
    })

    expect(await screen.findByText('Ruta creada.')).toBeInTheDocument()
  })
})
