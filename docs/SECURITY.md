# Seguridad del panel

Documento vivo con los principios aplicados, lo que ya está implementado y lo
que falta antes de producción. El SRS (`docs/SRS.md`) manda si hay conflicto.

## Principios y cómo se aplican

| Principio | Implementación |
|-----------|----------------|
| Confidencialidad | HTTPS/TLS en el proxy, cookies `Secure`/`HttpOnly`, contraseñas con PBKDF2 (Django), secretos fuera del repositorio (`.env`). |
| Integridad | Validación en servidor (serializers), transacciones atómicas en altas y desactivaciones, imágenes verificadas por firma binaria. |
| Disponibilidad | Throttling global y por endpoint, límites de tamaño de subida, paginación, timeouts del proxy. |
| Autenticidad | Sesión de Django + CSRF; login solo para superadmins activos; token de restablecimiento de un solo uso. |
| Mínimo privilegio | `IsSuperUser` en todos los endpoints de datos; clientes se gestionan pero no acceden. |
| Defensa en profundidad | Middleware de seguridad, permisos por vista, validación, auditoría y checks de despliegue. |
| Fallar cerrado | Con `DEBUG=False` los flags seguros se activan solos; `manage.py check` falla con clave insegura u hosts comodín. |
| Superficie mínima | Solo JSON en producción (sin navegador DRF), CORS con orígenes explícitos, sin borrado físico de usuarios. |
| No confiar en la entrada | Serializers + validadores; extensión, MIME, tamaño y cabecera real de las imágenes; consultas parametrizadas del ORM. |
| Auditabilidad | `AuditLog` para altas, cambios, bajas, login/logout, fallos de login y restablecimientos. |

## Ya implementado

- Autenticación por sesión con CSRF (`/api/v1/auth/csrf/` fija la cookie). La
  cookie CSRF **no** es `HttpOnly` porque la SPA debe leerla.
- Login con coste similar exista o no el usuario, para no filtrar por tiempo si
  el correo está registrado. Respuesta genérica en el restablecimiento.
- Throttling: `login` 5/min, `password_reset` 5/hora, `anon` 30/min,
  `user` 120/min. Requiere una caché compartida (por ejemplo Redis) si se
  despliegan varios procesos.
- Cookies `Secure` + `SameSite=Lax` y `HttpOnly` cuando `DEBUG=False`.
- Cabeceras `X-Content-Type-Options`, `X-Frame-Options: DENY`,
  `Referrer-Policy: same-origin`, `Cross-Origin-Opener-Policy`.
- Límites de subida (`DATA_UPLOAD_MAX_MEMORY_SIZE`,
  `FILE_UPLOAD_MAX_MEMORY_SIZE`) y validación de imágenes por firma binaria.
- Checks propios (`core.E001`, `core.E002`) y `manage.py check --deploy` en CI.
- Escaneo de dependencias en CI (`pip-audit`, `npm audit`) y Dependabot.
- Auditoría de acciones críticas sin guardar contraseñas ni tokens.

## Checklist antes de producción

1. **HTTPS obligatorio** en el proxy y `SECURE_SSL_REDIRECT=True`.
2. **HSTS**: empezar con `SECURE_HSTS_SECONDS=3600` y subir a un año cuando
   todo el dominio (incluidos subdominios) sea HTTPS.
3. `DJANGO_SECRET_KEY` de al menos 50 caracteres aleatorios y distinta por
   entorno. Nunca reutilizar la de desarrollo.
4. `DJANGO_ALLOWED_HOSTS` y `DJANGO_CORS_ALLOWED_ORIGINS` con los dominios
   reales. Sin `*`.
5. Si hay proxy: `USE_X_FORWARDED_PROTO=True` solo si el proxy **sobrescribe**
   `X-Forwarded-Proto`.
6. Servir el frontend con **CSP** en el host estático/proxy (el backend no
   puede fijar la política de la SPA). Mínimo recomendado:
   `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
   img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'`.
7. Caché compartida para throttling si hay más de un worker.
8. Backups de PostgreSQL documentados y probados (RNF-08).
9. Revisar `manage.py check --deploy` sin warnings en el entorno real.
10. Rotar credenciales de correo y de futuras integraciones (pago, WhatsApp).

## Fuera de alcance por ahora

- MFA/2FA: no lo pide el SRS; valorar si se comparten cuentas.
- Roles granulares: el panel es solo para superadmins (RN-01).
- CSP desde Django: la SPA se sirve aparte.
- WAF y protección DDoS: dependen del proveedor de despliegue.

## Verificación

```bash
cd backend
.venv/bin/python manage.py check
.venv/bin/python manage.py check --deploy --fail-level WARNING   # con env de producción
.venv/bin/pip-audit -r requirements.txt

cd ../frontend
npm audit --audit-level=high
```
