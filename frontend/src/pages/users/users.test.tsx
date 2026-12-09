import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/utils'
import type { Paginated, User } from '@/lib/api'

import { UsersPage } from './users'

const { listUsersMock, createUserMock, updateUserMock, requestUserPasswordResetMock } =
  vi.hoisted(() => ({
    listUsersMock: vi.fn(),
    createUserMock: vi.fn(),
    updateUserMock: vi.fn(),
    requestUserPasswordResetMock: vi.fn(),
  }))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    listUsers: listUsersMock,
    createUser: createUserMock,
    updateUser: updateUserMock,
    requestUserPasswordReset: requestUserPasswordResetMock,
  }
})

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: 'admin@example.com',
      nombre: 'Admin',
      tipo: 'admin',
      is_active: true,
      is_superuser: true,
      is_staff: true,
      date_joined: '2026-01-01T00:00:00Z',
      last_login: null,
    },
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

function buildUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    email: 'admin@example.com',
    nombre: 'Admin',
    tipo: 'admin',
    is_active: true,
    is_superuser: true,
    is_staff: true,
    date_joined: '2026-01-01T00:00:00Z',
    last_login: null,
    ...overrides,
  }
}

function buildPage(results: User[]): Paginated<User> {
  return { count: results.length, next: null, previous: null, results }
}

describe('UsersPage', () => {
  beforeEach(() => {
    listUsersMock.mockReset()
    createUserMock.mockReset()
    updateUserMock.mockReset()
    requestUserPasswordResetMock.mockReset()
  })

  it('lista los usuarios con su estado', async () => {
    listUsersMock.mockResolvedValue(
      buildPage([
        buildUser(),
        buildUser({ id: 2, email: 'inactivo@example.com', nombre: 'Suspendido', is_active: false }),
      ]),
    )

    renderWithProviders(<UsersPage />)

    expect(await screen.findByText('admin@example.com')).toBeInTheDocument()
    expect(screen.getByText('inactivo@example.com')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
  })

  it('crea un usuario desde el diálogo', async () => {
    listUsersMock.mockResolvedValue(buildPage([]))
    createUserMock.mockResolvedValue(buildUser({ id: 3, email: 'nuevo@example.com' }))

    const user = userEvent.setup()
    renderWithProviders(<UsersPage />)

    await screen.findByText('No hay usuarios que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))

    await user.type(screen.getByLabelText('Nombre'), 'Nuevo Admin')
    await user.type(screen.getByLabelText('Correo electrónico'), 'nuevo@example.com')
    await user.type(screen.getByLabelText('Contraseña temporal'), 'ClaveSegura123')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createUserMock).toHaveBeenCalledWith({
        email: 'nuevo@example.com',
        nombre: 'Nuevo Admin',
        tipo: 'admin',
        is_active: true,
        password: 'ClaveSegura123',
      })
    })

    expect(await screen.findByText('Usuario creado.')).toBeInTheDocument()
  })

  it('crea un cliente sin contraseña', async () => {
    listUsersMock.mockResolvedValue(buildPage([]))
    createUserMock.mockResolvedValue(
      buildUser({ id: 4, email: 'cliente@example.com', nombre: 'Cliente Nuevo', tipo: 'cliente' }),
    )

    const user = userEvent.setup()
    renderWithProviders(<UsersPage />)

    await screen.findByText('No hay usuarios que coincidan con el filtro.')
    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))

    await user.type(screen.getByLabelText('Nombre'), 'Cliente Nuevo')
    await user.type(screen.getByLabelText('Correo electrónico'), 'cliente@example.com')
    await user.selectOptions(screen.getByLabelText('Tipo de usuario'), 'cliente')

    expect(screen.queryByLabelText('Contraseña temporal')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(createUserMock).toHaveBeenCalledWith({
        email: 'cliente@example.com',
        nombre: 'Cliente Nuevo',
        tipo: 'cliente',
        is_active: true,
      })
    })
  })

  it('filtra por tipo de usuario', async () => {
    listUsersMock.mockResolvedValue(buildPage([]))

    const user = userEvent.setup()
    renderWithProviders(<UsersPage />)

    await screen.findByText('No hay usuarios que coincidan con el filtro.')
    await user.selectOptions(screen.getByLabelText('Filtrar por tipo'), 'cliente')

    await waitFor(() => {
      expect(listUsersMock).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'cliente' }))
    })
  })
})
