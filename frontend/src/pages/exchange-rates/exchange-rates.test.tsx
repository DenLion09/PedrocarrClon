import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/utils'
import type { ExchangeRate, Paginated } from '@/lib/api'

import { ExchangeRatesPage } from './exchange-rates'

const { listExchangeRatesMock, createExchangeRateMock } = vi.hoisted(() => ({
  listExchangeRatesMock: vi.fn(),
  createExchangeRateMock: vi.fn(),
}))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    listExchangeRates: listExchangeRatesMock,
    createExchangeRate: createExchangeRateMock,
  }
})

function buildExchangeRate(overrides: Partial<ExchangeRate> = {}): ExchangeRate {
  return {
    id: 1,
    moneda_origen: 'CUP',
    moneda_destino: 'USD',
    tasa: '0.004200',
    fecha: '2026-08-01',
    created_at: '2026-08-01T00:00:00Z',
    ...overrides,
  }
}

function buildPage(results: ExchangeRate[]): Paginated<ExchangeRate> {
  return { count: results.length, next: null, previous: null, results }
}

describe('ExchangeRatesPage', () => {
  beforeEach(() => {
    listExchangeRatesMock.mockReset()
    createExchangeRateMock.mockReset()
  })

  it('lista el histórico de tasas', async () => {
    listExchangeRatesMock.mockResolvedValue(
      buildPage([
        buildExchangeRate(),
        buildExchangeRate({
          id: 2,
          moneda_origen: 'USD',
          moneda_destino: 'EUR',
          tasa: '0.900000',
          fecha: '2026-08-02',
        }),
      ]),
    )

    renderWithProviders(<ExchangeRatesPage />)

    expect(await screen.findByText('0.004200')).toBeInTheDocument()
    expect(screen.getByText('0.900000')).toBeInTheDocument()
  })

  it('registra una tasa nueva', async () => {
    listExchangeRatesMock.mockResolvedValue(buildPage([]))
    createExchangeRateMock.mockResolvedValue(buildExchangeRate())

    const user = userEvent.setup()
    renderWithProviders(<ExchangeRatesPage />)

    await screen.findByText('No hay tasas que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nueva tasa' }))
    await user.type(screen.getByLabelText('Tasa'), '0.0042')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createExchangeRateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          moneda_origen: 'CUP',
          moneda_destino: 'USD',
          tasa: '0.004200',
        }),
      )
    })

    expect(await screen.findByText('Tasa de cambio registrada.')).toBeInTheDocument()
  })
})
