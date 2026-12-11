# AGENTS.md

## Project

Panel de administración (greenfield) para una agencia privada de ómnibus nacionales de Cuba.
Backend **Django + DRF**, frontend **React + Vite + TypeScript**, UI con
**Tailwind + shadcn/ui**. Requisitos completos en `docs/SRS.md`; ese documento
manda si hay conflicto con este archivo.

## Current state — read before assuming anything

- El scaffold de M0 ya existe: `backend/` (Django 5.2 + DRF, PostgreSQL) y
  `frontend/` (React 19 + Vite + TypeScript, Tailwind 4 + shadcn/ui).
- Ya hay build, tests, linter y CI básica (`.github/workflows/ci.yml`). Usa los
  comandos reales de la sección *Verification*; no inventes otros.
- **No hay destino de despliegue definido.** No añadas Docker, Terraform, CI de
  deploy ni configuración de infraestructura sin confirmarlo.

## Target layout

- `backend/` — proyecto Django + DRF, PostgreSQL.
- `frontend/` — app React + Vite (TypeScript).
- `docs/SRS.md` — fuente de verdad de requisitos y alcance.

## Git workflow (gitflow)

Configurado con `git-flow` (AVH Edition). Regla base: **nunca commitear
directamente en `main` ni en `develop`**.

| Rama | Origen | Destino | Uso |
|------|--------|---------|-----|
| `main` | — | — | Solo releases estables; se etiqueta `vX.Y.Z`. |
| `develop` | `main` | — | Integración continua; base de todo el trabajo. |
| `feature/<slug>` | `develop` | `develop` | Nueva funcionalidad o hito (ej. `feature/m0-scaffold`). |
| `release/<version>` | `develop` | `main` + `develop` | Estabilización previa a una release. |
| `hotfix/<slug>` | `main` | `main` + `develop` | Corrección urgente en producción. |

- **Cierre de feature: siempre vía Pull Request**, nunca con merge local.
  1. `git flow feature start <slug>` y `git push -u origin feature/<slug>`.
  2. Commits + `git push` en la rama.
  3. `gh pr create --base develop --fill`; si hay issue, añade `Closes #<n>` en
     el cuerpo para que quede enlazado.
  4. Mergea en GitHub (merge commit, sin squash, para preservar el historial
     gitflow) una vez pasen lint/tests/CI.
  5. `git checkout develop && git pull --ff-only`, luego
     `git flow feature delete <slug>` y `git push origin --delete feature/<slug>`.
- Los merges `release/*` y `hotfix/*` también se abren como PR hacia `main`
  (y luego hacia `develop`).
- `bugfix/*` y `support/*` están configurados pero **no se usan** por ahora.
- Los mensajes de commit siguen Conventional Commits (`feat:`, `fix:`, `docs:`,
  `chore:`, `test:`, `refactor:`), en español o inglés, imperativo y conciso.

## Toolchain

- Usa `mise` para Node y Python (`mise install`). Versiones fijadas en `mise.toml`
  (Node `26.14.0`, Python `3.12`); no las cambies sin motivo.
- Backend: Django 5.x, DRF, PostgreSQL.
- Frontend: React 19, Vite, TypeScript, Tailwind, shadcn/ui.

## Domain rules — no las rompas

- Interfaz y mensajes en **español** (`es-CU`).
- Monedas **CUP, USD, EUR**. Importes como `Decimal` con su moneda, nunca `float`.
  La tasa de cambio es configurable (tabla `ExchangeRate`), nunca hardcodeada.
- Zona horaria **`America/Havana`**; todas las fechas tz-aware.
- Acceso **solo superadmins** (`is_superuser`). No construyas roles/permisos
  granulares ni acceso de clientes salvo que el SRS cambie.
- Alcance inicial: **usuarios, destinos, rutas, tarifas, reservas**. Pagos y
  WhatsApp son integraciones de la reserva, no módulos con vida propia.
- Rutas/destinos con reservas se **desactivan**, no se eliminan.

## Conventions

- API REST versionada en `/api/v1/`; errores con el formato estándar de DRF.
- Lógica de negocio (precios, vigencia de tarifas, transiciones de estado) en el
  backend; el frontend no la duplica.
- Integraciones externas (pago, WhatsApp) detrás de una capa de servicio para
  poder cambiar de proveedor sin tocar reservas.
- Creación de reservas y confirmación de pagos en transacciones atómicas.

## Verification

Ejecuta los comandos desde el directorio indicado. El backend necesita
`DATABASE_URL` apuntando a PostgreSQL (por defecto
`postgres://postgres:postgres@localhost:5432/pedrocarr`).

### Backend (`backend/`)

```bash
python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
cp .env.example .env                       # ajusta DATABASE_URL
.venv/bin/python manage.py migrate
.venv/bin/python manage.py check
.venv/bin/ruff check . && .venv/bin/ruff format --check .
.venv/bin/pytest                           # todos los tests
.venv/bin/pytest tests/test_health.py::test_health_endpoint_is_public  # uno solo
```

### Frontend (`frontend/`)

```bash
npm install        # o npm ci en CI
npm run lint
npm run typecheck
npm test           # todos los tests
npx vitest run src/components/ui/button.test.tsx  # un solo archivo
npm run build
```

La CI (`.github/workflows/ci.yml`) ejecuta lint, migraciones, tests y build de
ambas partes sobre PostgreSQL 17.
