from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import User

ADMIN_PASSWORD = "ClaveSegura123"

DEMO_USERS = [
    {
        "email": "maria.admin@example.com",
        "nombre": "María Administradora",
        "tipo": User.TipoUsuario.ADMIN,
        "is_active": True,
    },
    {
        "email": "pedro.admin@example.com",
        "nombre": "Pedro Administrador",
        "tipo": User.TipoUsuario.ADMIN,
        "is_active": False,
    },
    {
        "email": "carlos.cliente@example.com",
        "nombre": "Carlos Cliente",
        "tipo": User.TipoUsuario.CLIENTE,
        "is_active": True,
    },
    {
        "email": "ana.cliente@example.com",
        "nombre": "Ana Cliente",
        "tipo": User.TipoUsuario.CLIENTE,
        "is_active": True,
    },
    {
        "email": "luis.cliente@example.com",
        "nombre": "Luis Cliente",
        "tipo": User.TipoUsuario.CLIENTE,
        "is_active": False,
    },
]


class Command(BaseCommand):
    """Crea usuarios de demostración para probar la gestión y los filtros."""

    help = "Crea administradores y clientes de demostración (idempotente)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Permite ejecutar el comando aunque DEBUG esté desactivado.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError("Este comando crea datos de prueba. Usa --force para ejecutarlo.")

        for data in DEMO_USERS:
            is_admin = data["tipo"] == User.TipoUsuario.ADMIN
            user, created = User.objects.get_or_create(
                email=data["email"],
                defaults={
                    "nombre": data["nombre"],
                    "tipo": data["tipo"],
                    "is_active": data["is_active"],
                    "is_staff": is_admin,
                    "is_superuser": is_admin,
                },
            )
            if not created:
                self.stdout.write(f"Ya existe: {user.email}")
                continue

            if is_admin:
                user.set_password(ADMIN_PASSWORD)
            else:
                user.set_unusable_password()
            user.save(update_fields=["password"])
            self.stdout.write(self.style.SUCCESS(f"Creado: {user.email} ({user.tipo})"))
