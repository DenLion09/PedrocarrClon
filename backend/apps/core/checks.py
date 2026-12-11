"""Comprobaciones de seguridad propias (se ejecutan con ``manage.py check``)."""

from django.conf import settings
from django.core.checks import Error, register

INSECURE_SECRET_PREFIX = "django-insecure-"


@register()
def check_production_secret_key(app_configs, **kwargs):
    """Falla si producción arranca con la clave de desarrollo o una débil."""

    if settings.DEBUG:
        return []

    secret_key = settings.SECRET_KEY or ""
    if (
        secret_key.startswith(INSECURE_SECRET_PREFIX)
        or len(secret_key) < 50
        or len(set(secret_key)) < 5
    ):
        return [
            Error(
                "DJANGO_SECRET_KEY no es apta para producción.",
                hint=(
                    "Define DJANGO_SECRET_KEY con al menos 50 caracteres "
                    "aleatorios y sin el prefijo 'django-insecure-'."
                ),
                id="core.E001",
            )
        ]

    return []


@register()
def check_allowed_hosts(app_configs, **kwargs):
    """Impide desplegar con ALLOWED_HOSTS comodín fuera de desarrollo."""

    if settings.DEBUG:
        return []

    if "*" in settings.ALLOWED_HOSTS:
        return [
            Error(
                "ALLOWED_HOSTS no puede contener '*' en producción.",
                hint="Enumera los dominios reales del panel.",
                id="core.E002",
            )
        ]

    return []
