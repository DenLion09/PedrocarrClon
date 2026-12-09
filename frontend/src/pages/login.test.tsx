import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/api'
import { renderWithProviders } from '@/test/utils'

import { LoginPage } from './login'

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }))

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    login: loginMock,
    logout: vi.fn(),
  }),
}))

describe('LoginPage', () => {
  beforeEach(() => {
    loginMock.mockReset()
  })

  it('envía el correo y la contraseña al iniciar sesión', async () => {
    loginMock.mockResolvedValue({
      id: 1,
      email: 'admin@example.com',
      nombre: 'Admin',
      is_active: true,
      is_superuser: true,
      is_staff: true,
      date_joined: '2026-01-01T00:00:00Z',
      last_login: null,
    })

    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('admin@example.com', 'ClaveSegura123')
    })
  })

  it('muestra el error de credenciales del backend', async () => {
    loginMock.mockRejectedValue(new ApiError(401, 'Correo o contraseña incorrectos.'))

    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'MalaClave123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeInTheDocument()
  })
})
