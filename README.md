# Pedrocarr — Panel de administración

Panel interno (solo superadmins) para una agencia privada de ómnibus nacionales
de Cuba. Gestiona usuarios, destinos, rutas, tarifas y reservas.

- **Backend:** Django 5.2 + Django REST Framework, PostgreSQL.
- **Frontend:** React 19 + Vite + TypeScript, Tailwind CSS 4 + shadcn/ui.
- **Requisitos:** [`mise`](https://mise.jdx.dev/) (fija Node 26 y Python 3.12).
- **Documentación de requisitos:** [`docs/SRS.md`](docs/SRS.md).

## Estructura

```
backend/    Proyecto Django + API DRF (/api/v1/)
frontend/   SPA React + Vite
docs/       SRS y documentación
```

## Puesta en marcha

```bash
mise install
```

### Backend

Requiere un PostgreSQL accesible. El valor por defecto es
`postgres://postgres:postgres@localhost:5432/pedrocarr`.

```bash
cd backend
cp .env.example .env        # ajusta DATABASE_URL y DJANGO_SECRET_KEY
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver
```

La API queda en `http://localhost:8000/api/v1/` y el admin de Django en
`http://localhost:8000/admin/`. Endpoint de salud:
`GET /api/v1/health/`.

> Para pruebas locales rápidas sin PostgreSQL puedes usar
> `DATABASE_URL=sqlite:///db.sqlite3`, pero el entorno real y la CI usan
> PostgreSQL.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite sirve en `http://localhost:5173` y redirige `/api` al backend en el puerto
8000. Configura `VITE_API_URL` en `frontend/.env` si necesitas otro destino.

## Autenticación y usuarios

- `GET /api/v1/auth/csrf/` fija la cookie CSRF.
- `POST /api/v1/auth/login/` y `POST /api/v1/auth/logout/` usan sesión.
- `GET /api/v1/auth/me/` devuelve el administrador autenticado.
- `GET/POST /api/v1/users/` y `GET/PATCH /api/v1/users/{id}/` gestionan
  administradores y clientes (no hay borrado: se desactivan). El campo `tipo`
  distingue `admin` (accede al panel) de `cliente` (solo se gestiona) y se puede
  filtrar con `?tipo=admin|cliente`.
- Solo los usuarios con `tipo=admin`, `is_superuser` e `is_active` pueden
  iniciar sesión en el panel. Los clientes se gestionan aquí pero no acceden.
- `POST /api/v1/users/{id}/reset-password/` envía el enlace a cualquier usuario
  activo, sea administrador o cliente.
- `POST /api/v1/auth/password-reset/` solicita un enlace por email y
  `POST /api/v1/auth/password-reset/confirm/` lo confirma.
- `POST /api/v1/users/{id}/reset-password/` envía el enlace a otro usuario.

### Destinos

- `GET/POST /api/v1/destinations/` y
  `GET/PATCH/DELETE /api/v1/destinations/{id}/`.
- Campos: `nombre` (único, sin distinguir mayúsculas), `provincia`,
  `descripcion`, `imagen` e `is_active`.
- `POST` y `PATCH` aceptan `multipart/form-data` para subir la imagen (JPG, PNG
  o WebP de hasta 2 MB). En desarrollo las imágenes se sirven desde `/media/`.
- Filtros: `?search=`, `?is_active=true|false`, `?provincia=`; el listado es
  paginado y ordenable con `?ordering=`.
- Si el destino tiene rutas o reservas asociadas no se elimina: se desactiva
  con `is_active=false` (RN-05). La pantalla está en `/destinos` de la SPA.

### Rutas

- `GET/POST /api/v1/routes/` y `GET/PATCH/DELETE /api/v1/routes/{id}/`.
- Campos: `origen` y `destino` (IDs de destino, obligatorios y distintos),
  `tipo_transporte` (`omnibus`, `minibus`, `auto`), `duracion_min`,
  `distancia_km` e `is_active`.
- No se permiten dos rutas con el mismo origen, destino y tipo de transporte.
- Filtros: `?search=`, `?is_active=true|false`, `?origen=`, `?destino=`,
  `?tipo_transporte=`; el listado es paginado y ordenable con `?ordering=`.
- Una ruta con tarifas o reservas asociadas no se elimina: se desactiva
  (RN-05). La pantalla está en `/rutas` de la SPA.

### Tarifas

- `GET/POST /api/v1/rates/` y `GET/PATCH/DELETE /api/v1/rates/{id}/`.
- Campos: `ruta` (ID), `moneda` (`CUP`, `USD`, `EUR`), `tipo_pasajero`
  (`adulto`, `nino`, `carga_sin_acompanante`), `precio`, `vigente_desde`,
  `vigente_hasta` (opcional) e `is_active`.
- Se impide el solapamiento de vigencias activas para la misma ruta, tipo de
  pasajero y moneda (RF-TAR-05).
- Filtros: `?search=`, `?is_active=`, `?ruta=`, `?moneda=`,
  `?tipo_pasajero=` y `?vigente=AAAA-MM-DD` (tarifas activas vigentes esa
  fecha). La pantalla está en `/tarifas`.
- `POST /api/v1/rates/quote/` calcula el total de una reserva con las tarifas
  vigentes (RF-TAR-02):

  ```json
  {
    "ruta": 1,
    "fecha_viaje": "2026-08-15",
    "moneda": "CUP",
    "adultos": 2,
    "ninos": 1,
    "bultos": 2,
    "moneda_equivalente": "USD"
  }
  ```

  Devuelve las líneas por tipo de tarifa —incluida la carga sin acompañante,
  donde el precio unitario se multiplica por los `bultos`—, el `total` y, si
  se pide, el `equivalente` convertido con la tasa vigente a la fecha de viaje
  (RF-TAR-04).

### Tasas de cambio

- `GET/POST /api/v1/exchange-rates/` (solo consulta y alta: las tasas no se
  editan, se registra una nueva fecha).
- Campos: `moneda_origen`, `moneda_destino`, `tasa` (unidades de destino por
  unidad de origen) y `fecha`. Las monedas deben ser distintas y solo puede
  existir una tasa por par y fecha.
- Filtros: `?moneda_origen=`, `?moneda_destino=`, `?fecha=` y `?ordering=`.
  La pantalla está en `/tasas-de-cambio`.

El correo usa la consola en desarrollo (`EMAIL_BACKEND` sin definir y
`DJANGO_DEBUG=True`). Para SMTP configura `EMAIL_*`, `DEFAULT_FROM_EMAIL` y
`FRONTEND_URL` en `backend/.env` (ver `.env.example`). Las acciones críticas
quedan en `AuditLog` y son visibles en el admin de Django.

La sesión está configurada para **caducar al cerrar el navegador**
(`SESSION_EXPIRE_AT_BROWSER_CLOSE=True`, ajustable por entorno).

### Datos de demostración

Con `DJANGO_DEBUG=True`:

```bash
cd backend
.venv/bin/python manage.py seed_demo_users
```

Crea administradores y clientes de ejemplo (idempotente). Los administradores
usan la contraseña `ClaveSegura123`; los clientes no tienen contraseña. En
producción exige `--force`.

## Comandos de verificación

| Dónde | Comando | Qué hace |
|-------|---------|----------|
| `backend/` | `.venv/bin/ruff check .` | Lint |
| `backend/` | `.venv/bin/ruff format --check .` | Formato |
| `backend/` | `.venv/bin/python manage.py check` | Chequeos de Django y seguridad |
| `backend/` | `.venv/bin/python manage.py check --deploy --fail-level WARNING` | Checklist de despliegue |
| `backend/` | `.venv/bin/pip-audit -r requirements.txt` | Vulnerabilidades de dependencias |
| `backend/` | `.venv/bin/pytest` | Tests (requiere `DATABASE_URL`) |
| `frontend/` | `npm run lint` | ESLint |
| `frontend/` | `npm run typecheck` | TypeScript |
| `frontend/` | `npm test` | Vitest |
| `frontend/` | `npm audit --audit-level=high` | Vulnerabilidades de dependencias |
| `frontend/` | `npm run build` | Build de producción |

Las decisiones y el checklist de seguridad están en
[`docs/SECURITY.md`](docs/SECURITY.md).

La CI de GitHub Actions (`.github/workflows/ci.yml`) ejecuta todo lo anterior
sobre PostgreSQL 17.

## Notas

- Idioma de interfaz y mensajes: español (`es-CU`). Django no incluye locale
  `es_CU`, por lo que el backend usa `es`; los formatos localizados se aplican en
  el frontend.
- Zona horaria: `America/Havana`, fechas tz-aware.
- Importes como `Decimal` con moneda (CUP, USD, EUR); nunca `float`.
- Rutas y destinos con reservas se desactivan, no se eliminan.
- No hay destino de despliegue definido todavía; no se incluye Docker ni
  infraestructura.
