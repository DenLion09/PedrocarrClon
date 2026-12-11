# SRS — Panel de Administración · Agencia de Viajes Nacional (Cuba)

> Estado: borrador v0.1 (greenfield). Fuente de verdad de requisitos.
> Si `AGENTS.md` y este documento difieren, manda este documento.

## 1. Propósito y alcance

Panel interno de administración para una agencia privada de ómnibus nacionales
de Cuba. Uso exclusivo de **superadmins**. Permite gestionar el catálogo de rutas
(destinos, rutas y tarifas) y las reservas de pasajeros, con cobros vía pasarela
de pago y notificaciones por WhatsApp.

**Dentro del alcance inicial**

- Autenticación y gestión de usuarios superadmin.
- Catálogo: destinos, rutas y tarifas.
- Reservas (con datos de cliente embebidos) y su ciclo de vida.
- Pagos asociados a reservas (integrado con pasarela).
- Notificaciones transaccionales por WhatsApp.

**Fuera del alcance inicial**

- Portal público / web de cliente final.
- Acceso de clientes al panel.
- Roles o permisos granulares (solo superadmin).
- Facturación fiscal / contabilidad formal.
- Inventario de proveedores externos (vuelos/hoteles) y sincronización de disponibilidad.
- Multi-tenant.

## 2. Stack y arquitectura

| Capa | Decisión |
|------|----------|
| Backend | Django 5.x + Django REST Framework, PostgreSQL |
| Frontend | React 19 + Vite + TypeScript, Tailwind CSS + shadcn/ui |
| Runtime | Node `26.14.0`, Python `3.12` (fijados en `mise.toml`) |
| API | REST versionada en `/api/v1/` |
| Zona horaria | `America/Havana` (fechas tz-aware en BD y API) |
| Idioma | Español (`es-CU`) |
| Monedas | CUP, USD, EUR |

Arquitectura: SPA React que consume la API DRF. La lógica de negocio (cálculo de
precios, vigencia de tarifas, transiciones de estado) vive en el backend.

## 3. Actores

| Actor | Descripción |
|-------|-------------|
| Superadmin | Único rol. Acceso total al panel y a la configuración. |
| Cliente | No accede al sistema; sus datos se registran dentro de una reserva. |
| Pasarela de pago | Sistema externo que procesa cobros. |
| WhatsApp | Canal externo de notificaciones al cliente. |

## 4. Requisitos funcionales

Prioridad: **M** = must, **S** = should, **C** = could.

### 4.1 Usuarios y acceso (`RF-USR`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-USR-01 | Iniciar/cerrar sesión con email y contraseña. | M |
| RF-USR-02 | Crear, editar, activar/desactivar usuarios superadmin. | M |
| RF-USR-03 | Restablecer contraseña (flujo por email o generación manual por otro superadmin). | M |
| RF-USR-04 | Registrar auditoría de acciones críticas (quién, qué, cuándo). | S |
| RF-USR-05 | Bloquear la desactivación del último superadmin activo. | M |

### 4.2 Destinos (`RF-DES`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-DES-01 | CRUD de destinos: nombre, provincia, descripción, imagen, estado (activo o inactivo). | M |
| RF-DES-03 | Los destinos deben ser únicos (nombre único). | M |

### 4.3 Rutas (`RF-RUT`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-RUT-01 | CRUD de rutas: origen, destino, tipo de transporte, duración estimada, distancia, activo. | M |
| RF-RUT-02 | Impedir origen = destino. | M |
| RF-RUT-03 | Listar/filtrar por origen, destino y estado. | M |
| RF-RUT-04 | Desactivar una ruta sin borrar su historial de reservas. | M |

### 4.4 Tarifas (`RF-TAR`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-TAR-01 | CRUD de tarifas por ruta: precio, moneda (CUP/USD/EUR), tipo de tarifa (adulto, niño o carga sin acompañante), vigencia desde/hasta, activo. | M |
| RF-TAR-02 | Calcular el total de una reserva según tarifa vigente y número/tipo de pasajeros y bultos de carga. | M |
| RF-TAR-03 | Gestionar tasas de cambio configurables CUP↔USD↔EUR (con fecha); nunca hardcodear. | M |
| RF-TAR-04 | Mostrar importes en la moneda de la tarifa y su equivalente convertido. | S |
| RF-TAR-05 | Impedir solapamiento de vigencias para la misma ruta + tipo de pasajero + moneda. | S |

### 4.5 Reservas (`RF-RES`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-RES-01 | Crear reserva con datos del cliente (nombre, documento, teléfono, email), ruta, fecha de viaje y pasajeros. | M |
| RF-RES-02 | Estados: `pendiente` → `confirmada` → `completada`; `cancelada` desde pendiente/confirmada. | M |
| RF-RES-03 | Calcular y persistir el total y la moneda al crear/editar. | M |
| RF-RES-04 | Editar y cancelar reservas; conservar historial de cambios de estado. | M |
| RF-RES-05 | Listar con búsqueda por cliente/documento y filtros por estado, ruta y rango de fechas. | M |
| RF-RES-06 | Pantalla de detalle de una reserva (solo lectura) con: datos del cliente y de la ruta, estado actual, total y moneda, lista de pasajeros, pagos registrados (monto y estado) y notificaciones WhatsApp enviadas (fecha y estado). Las acciones de edición y cancelación son RF-RES-04. | M |
| RF-RES-08 | Notificar al cliente por WhatsApp cuando una reserva se modifique o se cancele, registrando el envío. Si la notificación falla, la operación no se revierte y el envío queda para reintento. | M |

### 4.6 Pagos (`RF-PAG`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-PAG-01 | Registrar pago asociado a una reserva: monto, moneda, método, referencia externa, estado. | M |
| RF-PAG-02 | Integrar pasarela de pago para iniciar y confirmar cobros (proveedor por definir). | M |
| RF-PAG-03 | Actualizar la reserva a `confirmada` cuando el pago se confirme. | M |
| RF-PAG-04 | Registrar y mostrar conciliación de pagos (pagado, pendiente, reembolsado). | S |
| RF-PAG-05 | Manejar idempotencia y reintentos de webhooks de la pasarela. | M |

### 4.7 Notificaciones WhatsApp (`RF-WA`)

| ID | Requisito | Prio |
|----|-----------|------|
| RF-WA-01 | Enviar confirmación de reserva al cliente por WhatsApp. | M |
| RF-WA-02 | Enviar aviso de cancelación/cambio de estado. | S |
| RF-WA-03 | Registrar envíos (destino, plantilla, estado, error) para auditoría. | M |
| RF-WA-04 | Reintentar envíos fallidos de forma controlada. | C |

## 5. Reglas de negocio

- RN-01: Solo usuarios `is_superuser` activos pueden autenticarse en el panel.
- RN-02: Los importes se guardan como `Decimal` con su moneda; nunca `float`.
- RN-03: La conversión usa la tasa vigente a la fecha de la operación y se guarda como snapshot en la reserva.
- RN-04: Una reserva usa la tarifa vigente para la fecha de viaje; si no existe, no se puede confirmar.
- RN-05: Las rutas y destinos se desactivan, no se eliminan si tienen reservas.
- RN-06: Toda fecha/hora se almacena y expone en `America/Havana`.
- RN-07: El total de una reserva = Σ (precio de tarifa × pasajeros del tipo correspondiente) + (precio de tarifa de carga × bultos sin acompañante).
- RN-08: No se puede cancelar una reserva ya `completada`.
- RN-09: Toda modificación o cancelación de una reserva dispara una notificación WhatsApp al cliente. Un fallo de envío se registra para reintento y no revierte la operación.

## 6. Requisitos no funcionales

| ID | Requisito |
|----|-----------|
| RNF-01 | Seguridad: HTTPS, contraseñas hasheadas (Django), CSRF, protección de sesión y rate limiting en login. |
| RNF-02 | Autorización: todo endpoint exige superadmin autenticado; sin acceso anónimo a datos. |
| RNF-03 | Rendimiento: listados paginados; objetivo p95 < 500 ms en endpoints de catálogo/reservas. |
| RNF-04 | Auditoría: acciones críticas y transiciones de estado quedan registradas con usuario y timestamp. |
| RNF-05 | Integridad: transacciones atómicas en creación de reservas y confirmación de pagos. |
| RNF-06 | i18n: interfaz y mensajes en español; formatos de fecha/moneda localizados. |
| RNF-07 | Accesibilidad: objetivo WCAG 2.1 AA en las pantallas principales. |
| RNF-08 | Respaldos: estrategia de backup de PostgreSQL documentada antes de producción. |
| RNF-09 | Observabilidad: logs estructurados y trazabilidad de integraciones externas. |

## 7. Modelo de datos (entidades clave)

| Entidad | Campos principales |
|---------|--------------------|
| `User` | email (único), password, nombre, `is_superuser`, `is_active`, timestamps |
| `Destination` | nombre (único), provincia, descripción, imagen, estado (activo/inactivo) |
| `Route` | origen (FK Destination), destino (FK Destination), tipo_transporte, duración_min, distancia_km, activo |
| `Rate` | ruta (FK), moneda, tipo_pasajero (`adulto`/`niño`/`carga_sin_acompanante`), precio, vigente_desde, vigente_hasta, activo |
| `ExchangeRate` | moneda_origen, moneda_destino, tasa, fecha |
| `Booking` | cliente_nombre, cliente_documento, cliente_telefono, cliente_email, ruta (FK), fecha_viaje, estado, moneda, total, tasa_snapshot, timestamps |
| `Passenger` | reserva (FK), nombre, tipo, documento |
| `Payment` | reserva (FK), monto, moneda, método, referencia_externa, estado, timestamps |
| `Notification` | reserva (FK), canal (`whatsapp`), plantilla, destino, estado, error, timestamps |
| `AuditLog` | usuario (FK), acción, entidad, entidad_id, detalle (JSON), timestamp |

## 8. API (DRF, `/api/v1/`)

| Recurso | Endpoints |
|---------|-----------|
| Auth | `POST /auth/login/`, `POST /auth/logout/`, `GET /auth/me/` |
| Usuarios | `GET/POST /users/`, `GET/PATCH /users/{id}/`, `POST /users/{id}/reset-password/` |
| Destinos | `GET/POST /destinations/`, `GET/PATCH/DELETE /destinations/{id}/` |
| Rutas | `GET/POST /routes/`, `GET/PATCH/DELETE /routes/{id}/` |
| Tarifas | `GET/POST /rates/`, `GET/PATCH/DELETE /rates/{id}/` |
| Tasas de cambio | `GET/POST /exchange-rates/` |
| Reservas | `GET/POST /bookings/`, `GET/PATCH /bookings/{id}/`, `POST /bookings/{id}/cancel/` |
| Pagos | `GET/POST /payments/`, `POST /payments/webhook/` |
| Notificaciones | `GET /notifications/`, `POST /notifications/{id}/retry/` |

Convenciones: paginación por defecto, filtros por query params, errores de
validación con el formato estándar de DRF.

## 9. UI / UX (pantallas)

- Login.
- Dashboard (resumen de reservas por estado y próximas salidas).
- Usuarios: listado + formulario.
- Destinos: listado + formulario.
- Rutas: listado + formulario.
- Tarifas: listado + formulario (con vigencia y moneda).
- Reservas: listado con filtros, detalle con pasajeros/pagos/notificaciones, formulario de creación/edición.
- Pagos: listado y detalle de conciliación.
- Configuración: tasas de cambio y ajustes de integraciones.

Componentes con Tailwind + shadcn/ui; tablas con paginación y estados de carga/error/vacío.

## 10. Integraciones

| Integración | Uso | Estado |
|-------------|-----|--------|
| Pasarela de pago | Cobro y confirmación de reservas | Proveedor por definir |
| WhatsApp | Notificaciones transaccionales | Proveedor por definir (Meta Cloud API o Twilio) |

Ambas integraciones deben aislarse detrás de una capa de servicio para poder
cambiar de proveedor sin tocar la lógica de reservas.

## 11. Restricciones y supuestos

- No hay destino de despliegue definido todavía; no se asume infraestructura cloud.
- El equipo es pequeño; se prioriza simplicidad sobre microservicios.
- Los datos de clientes se capturan manualmente por el superadmin.
- La conectividad puede ser limitada; evitar payloads y dependencias pesadas.

## 12. Hitos sugeridos

1. **M0** — Scaffold backend/frontend, toolchain y CI básica.
2. **M1** — Auth + gestión de usuarios superadmin.
3. **M2** — Catálogo: destinos, rutas, tarifas y tasas de cambio.
4. **M3** — Reservas (creación, estados, cálculo de total).
5. **M4** — Pagos e integración con pasarela.
6. **M5** — Notificaciones WhatsApp.
7. **M6** — Auditoría, hardening y respaldos.

## 13. Preguntas abiertas

1. ¿Qué pasarela de pago se usará y qué monedas soporta?
2. ¿Qué proveedor de WhatsApp (Meta Cloud API, Twilio, otro)?
3. ¿La autenticación será email/contraseña propia o SSO?
4. ¿Se requiere comprobante/factura en PDF y con qué formato?
5. ¿Cómo se define y actualiza la tasa de cambio (manual, fuente externa)?
6. ¿Se necesita exportar reportes (CSV/Excel) en la primera versión?
7. ¿Límite esperado de reservas/usuarios para dimensionar la BD?
