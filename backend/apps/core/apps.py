from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.core"
    verbose_name = "Núcleo"

    def ready(self) -> None:
        # Registra las comprobaciones de seguridad de ``manage.py check``.
        from apps.core import checks  # noqa: F401
