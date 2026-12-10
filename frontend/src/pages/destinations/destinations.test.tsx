import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/utils'
import type { Destination, Paginated } from '@/lib/api'

import { DestinationsPage } from './destinations'

const { listDestinationsMock, createDestinationMock, updateDestinationMock, deleteDestinationMock } =
  vi.hoisted(() => ({
    listDestinationsMock: vi.fn(),
    createDestinationMock: vi.fn(),
    updateDestinationMock: vi.fn(),
    deleteDestinationMock: vi.fn(),
  }))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    listDestinations: listDestinationsMock,
    createDestination: createDestinationMock,
    updateDestination: updateDestinationMock,
    deleteDestination: deleteDestinationMock,
  }
})

function buildDestination(overrides: Partial<Destination> = {}): Destination {
  return {
    id: 1,
    nombre: 'La Habana',
    provincia: 'Mayabeque',
    pais: 'Cuba',
    descripcion: 'Capital',
    imagen: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function buildPage(results: Destination[]): Paginated<Destination> {
  return { count: results.length, next: null, previous: null, results }
}

describe('DestinationsPage', () => {
  beforeEach(() => {
    listDestinationsMock.mockReset()
    createDestinationMock.mockReset()
    updateDestinationMock.mockReset()
    deleteDestinationMock.mockReset()
  })

  it('lista los destinos con su estado', async () => {
    listDestinationsMock.mockResolvedValue(
      buildPage([
        buildDestination(),
        buildDestination({
          id: 2,
          nombre: 'Varadero',
          provincia: 'Matanzas',
          is_active: false,
        }),
      ]),
    )

    renderWithProviders(<DestinationsPage />)

    expect(await screen.findByText('La Habana')).toBeInTheDocument()
    expect(screen.getByText('Varadero')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
  })

  it('crea un destino desde el diálogo', async () => {
    listDestinationsMock.mockResolvedValue(buildPage([]))
    createDestinationMock.mockResolvedValue(
      buildDestination({ id: 3, nombre: 'Trinidad', provincia: 'Sancti Spíritus' }),
    )

    const user = userEvent.setup()
    renderWithProviders(<DestinationsPage />)

    await screen.findByText('No hay destinos que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nuevo destino' }))

    await user.type(screen.getByLabelText('Nombre'), 'Trinidad')
    await user.type(screen.getByLabelText('Provincia'), 'Sancti Spíritus')
    await user.type(screen.getByLabelText('Descripción'), 'Ciudad colonial')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createDestinationMock).toHaveBeenCalledWith({
        nombre: 'Trinidad',
        provincia: 'Sancti Spíritus',
        pais: 'Cuba',
        descripcion: 'Ciudad colonial',
        is_active: true,
      })
    })

    expect(await screen.findByText('Destino creado.')).toBeInTheDocument()
  })

  it('desactiva un destino', async () => {
    listDestinationsMock.mockResolvedValue(buildPage([buildDestination()]))
    updateDestinationMock.mockResolvedValue(buildDestination({ is_active: false }))

    const user = userEvent.setup()
    renderWithProviders(<DestinationsPage />)

    await screen.findByText('La Habana')
    await user.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => {
      expect(updateDestinationMock).toHaveBeenCalledWith(1, { is_active: false })
    })
    expect(await screen.findByText('Destino desactivado.')).toBeInTheDocument()
  })

  it('elimina un destino tras confirmar', async () => {
    listDestinationsMock.mockResolvedValue(buildPage([buildDestination()]))
    deleteDestinationMock.mockResolvedValue(undefined)

    const user = userEvent.setup()
    renderWithProviders(<DestinationsPage />)

    await screen.findByText('La Habana')
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => {
      expect(deleteDestinationMock).toHaveBeenCalledWith(1)
    })
    expect(await screen.findByText('Destino eliminado.')).toBeInTheDocument()
  })

  it('filtra por estado', async () => {
    listDestinationsMock.mockResolvedValue(buildPage([]))

    const user = userEvent.setup()
    renderWithProviders(<DestinationsPage />)

    await screen.findByText('No hay destinos que coincidan con el filtro.')
    await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'inactive')

    await waitFor(() => {
      expect(listDestinationsMock).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: false }),
      )
    })
  })
})
