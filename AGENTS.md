# AGENTS.md

## Project

Panel de administración (greenfield) para una agencia privada de ómnibus nacionales de Cuba.
Backend **Django + DRF**, frontend **React + Vite + TypeScript**, UI con
**Tailwind + shadcn/ui**. Requisitos completos en `docs/SRS.md`; ese documento
manda si hay conflicto con este archivo.

## Current state — read before assuming anything

- El repo aún **no tiene código**: solo `mise.toml`, este archivo y `docs/SRS.md`.
- No hay build, tests, linter ni CI. **No inventes comandos**: al scaffoldear,
  crea los scripts reales y actualiza la sección *Verification*.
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

- Usa `git flow feature start <slug>` / `git flow feature finish <slug>` (y los
  equivalentes de `release`/`hotfix`) en lugar de merges manuales.
- `bugfix/*` y `support/*` están configurados pero **no se usan** por ahora.
- Publica la rama al empezar: `git push -u origin feature/<slug>`.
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

> Pendiente: no existen scripts todavía. Documenta aquí los comandos reales
> (migraciones, lint, typecheck, test, un solo test) en cuanto se cree el scaffold.
