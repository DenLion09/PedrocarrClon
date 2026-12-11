import { Route, Routes } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { ProtectedRoute } from '@/components/protected-route'
import { ForgotPasswordPage } from '@/pages/forgot-password'
import { DestinationsPage } from '@/pages/destinations/destinations'
import { ExchangeRatesPage } from '@/pages/exchange-rates/exchange-rates'
import { HomePage } from '@/pages/home'
import { LoginPage } from '@/pages/login'
import { NotFoundPage } from '@/pages/not-found'
import { RatesPage } from '@/pages/rates/rates'
import { ResetPasswordPage } from '@/pages/reset-password'
import { RoutesPage } from '@/pages/routes/routes'
import { UsersPage } from '@/pages/users/users'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />
      <Route path="/restablecer-contrasena" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/usuarios" element={<UsersPage />} />
          <Route path="/destinos" element={<DestinationsPage />} />
          <Route path="/rutas" element={<RoutesPage />} />
          <Route path="/tarifas" element={<RatesPage />} />
          <Route path="/tasas-de-cambio" element={<ExchangeRatesPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
