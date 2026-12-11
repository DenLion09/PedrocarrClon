import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/utils'
import type { Paginated, Rate, Route, RouteSummary } from '@/lib/api'

import { RatesPage } from './rates'

const { listRatesMock, listAllRoutesMock, createRateMock, updateRateMock, deleteRateMock, quoteRateMock } =
  vi.hoisted(() => ({
    listRatesMock: vi.fn(),
    listAllRoutesMock: vi.fn(),
    createRateMock: vi.fn(),
    updateRateMock: vi.fn(),
    deleteRateMock: vi.fn(),
    quoteRateMock: vi.fn(),
  }))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    listRates: listRatesMock,
    listAllRoutes: listAllRoutesMock,
    createRate: createRateMock,
    updateRate: updateRateMock,
    deleteRate: deleteRateMock,
    quoteRate: quoteRateMock,
  }
})

const routeSummary: RouteSummary = {
  id: 1,
  origen: { id: 1, nombre: 'La Habana', provincia: 'La Habana' },
  destino: { id: 2, nombre: 'Varadero', provincia: 'Matanzas' },
  tipo_transporte: 'omnibus',
  tipo_transporte_display: 'Ómnibus',
}

const route: Route = {
  id: 1,
  origen: 1,
  destino: 2,
  origen_detalle: routeSummary.origen,
  destino_detalle: routeSummary.destino,
  tipo_transporte: 'omnibus',
  tipo_transporte_display: 'Ómnibus',
  duracion_min: 120,
  distancia_km: '140.0',
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function buildRate(overrides: Partial<Rate> = {}): Rate {
  return {
    id: 1,
    ruta: 1,
    ruta_detalle: routeSummary,
    moneda: 'CUP',
    tipo_pasajero: 'adulto',
    tipo_pasajero_display: 'Adulto',
    precio: '1500.00',
    vigente_desde: '2026-01-01',
    vigente_hasta: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function buildPage(results: Rate[]): Paginated<Rate> {
  return { count: results.length, next: null, previous: null, results }
}

describe('RatesPage', () => {
  beforeEach(() => {
    listRatesMock.mockReset()
    listAllRoutesMock.mockReset()
    createRateMock.mockReset()
    updateRateMock.mockReset()
    deleteRateMock.mockReset()
    quoteRateMock.mockReset()

    listAllRoutesMock.mockResolvedValue([route])
  })

  it('lista las tarifas con precio, vigencia y estado', async () => {
    listRatesMock.mockResolvedValue(
      buildPage([buildRate(), buildRate({ id: 2, moneda: 'USD', is_active: false })]),
    )

    renderWithProviders(<RatesPage />)

    expect((await screen.findAllByText('La Habana → Varadero')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Adulto')).toHaveLength(2)
    expect(screen.getByText('Activa')).toBeInTheDocument()
    expect(screen.getByText('Inactiva')).toBeInTheDocument()
  })

  it('crea una tarifa desde el diálogo', async () => {
    listRatesMock.mockResolvedValue(buildPage([]))
    createRateMock.mockResolvedValue(buildRate())

    const user = userEvent.setup()
    renderWithProviders(<RatesPage />)

    await screen.findByText('No hay tarifas que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nueva tarifa' }))

    await screen.findByRole('option', { name: /La Habana → Varadero/ })
    await user.selectOptions(screen.getByLabelText('Ruta'), '1')
    await user.type(screen.getByLabelText('Precio unitario'), '1500')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createRateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          ruta: 1,
          moneda: 'CUP',
          tipo_pasajero: 'adulto',
          precio: '1500.00',
        }),
      )
    })

    expect(await screen.findByText('Tarifa creada.')).toBeInTheDocument()
  })

  it('calcula el total de una reserva con tarifas vigentes', async () => {
    listRatesMock.mockResolvedValue(buildPage([]))
    quoteRateMock.mockResolvedValue({
      ruta: 1,
      fecha_viaje: '2026-08-15',
      moneda: 'CUP',
      lineas: [
        {
          tipo_pasajero: 'adulto',
          cantidad: 2,
          precio_unitario: '1500.00',
          subtotal: '3000.00',
          tarifa_id: 1,
        },
      ],
      total: '3000.00',
      equivalente: { moneda: 'USD', tasa: '0.004200', total: '12.60' },
    })

    const user = userEvent.setup()
    renderWithProviders(<RatesPage />)

    await screen.findByText('No hay tarifas que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Calcular total' }))

    await screen.findByRole('option', { name: /La Habana → Varadero/ })
    await user.selectOptions(screen.getByLabelText('Ruta'), '1')
    await user.clear(screen.getByLabelText('Adultos'))
    await user.type(screen.getByLabelText('Adultos'), '2')
    await user.clear(screen.getByLabelText('Bultos de carga'))
    await user.type(screen.getByLabelText('Bultos de carga'), '1')
    await user.click(screen.getByRole('button', { name: 'Calcular' }))

    await waitFor(() => {
      expect(quoteRateMock).toHaveBeenCalledWith(
        expect.objectContaining({ ruta: 1, adultos: 2, ninos: 0, bultos: 1, moneda: 'CUP' }),
        expect.anything(),
      )
    })

    expect(await screen.findByText(/Total:/)).toBeInTheDocument()
    expect(screen.getByText(/Equivalente:/)).toBeInTheDocument()
  })
})
