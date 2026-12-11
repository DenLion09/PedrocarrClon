import { Bus, LogOut } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-secondary text-secondary-foreground'
      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
  )

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-3">
          <Link to="/" className="flex items-center gap-2">
            <Bus className="size-5 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Pedrocarr</p>
              <p className="text-xs text-muted-foreground">Panel de administración</p>
            </div>
          </Link>

          <nav className="flex items-center gap-1 md:ml-6" aria-label="Navegación principal">
            <NavLink to="/" end className={navLinkClass}>
              Inicio
            </NavLink>
            <NavLink to="/usuarios" className={navLinkClass}>
              Usuarios
            </NavLink>
            <NavLink to="/destinos" className={navLinkClass}>
              Destinos
            </NavLink>
            <NavLink to="/rutas" className={navLinkClass}>
              Rutas
            </NavLink>
            <NavLink to="/tarifas" className={navLinkClass}>
              Tarifas
            </NavLink>
            <NavLink to="/tasas-de-cambio" className={navLinkClass}>
              Tasas
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
              <LogOut aria-hidden="true" />
              Salir
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
